// Вход, регистрация и профиль студента (Supabase Auth + таблица profiles).
// Модуль ничего не рисует: только состояние и действия. UI — в account.js.
import { supabase } from './supabase.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

let session = null;
let profile = null;
const listeners = new Set();

export const user = () => session?.user || null;
export const currentProfile = () => profile;
export const isEditor = () => ['editor', 'admin'].includes(profile?.role);

// куда вернуть пользователя после письма (подтверждение почты, сброс пароля)
const redirectTo = () => location.origin + location.pathname;

function emit(event) { for (const fn of listeners) fn(event, user(), profile); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

async function loadProfile() {
  if (!session) { profile = null; return; }
  const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (error) console.warn('[auth] профиль:', error.message);
  profile = data || null;
}

export async function init() {
  supabase.auth.onAuthStateChange((event, s) => {
    session = s;
    if (s) clearPending();
    // запрос к базе внутри колбэка может зависнуть — выносим из него
    setTimeout(async () => {
      await loadProfile();
      // убрать ?code=… из адреса после входа по ссылке из письма
      const q = new URLSearchParams(location.search);
      if (q.has('code')) { q.delete('code'); history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '') + location.hash); }
      emit(event);
    }, 0);
  });
  const { data } = await supabase.auth.getSession();
  session = data.session;
  if (session) clearPending();
  await loadProfile();
}

// какие способы входа включены в проекте (Google и т. п. включаются в панели Supabase)
let providersPromise = null;
export function providers() {
  providersPromise ||= fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
    .then((r) => r.json()).then((s) => s.external || {}).catch(() => ({ email: true }));
  return providersPromise;
}

// Понятные сообщения вместо английских ошибок Supabase
function humanError(error) {
  const m = (error?.message || String(error)).toLowerCase();
  if (m.includes('invalid login credentials')) return 'Неверная почта или пароль.';
  if (m.includes('email not confirmed')) return 'Почта ещё не подтверждена — открой ссылку из письма.';
  if (m.includes('user already registered')) return 'Такая почта уже зарегистрирована. Попробуй войти.';
  if (m.includes('password should be') || m.includes('weak')) return 'Пароль слишком простой: минимум 6 символов.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Слишком много попыток. Подожди немного и попробуй снова.';
  if (m.includes('unable to validate email') || m.includes('invalid format')) return 'Проверь адрес почты.';
  if (m.includes('failed to fetch')) return 'Нет связи с сервером. Проверь интернет.';
  return error?.message || 'Что-то пошло не так.';
}
const wrap = async (p) => { const { data, error } = await p; if (error) throw new Error(humanError(error)); return data; };

export const signIn = (email, password) => wrap(supabase.auth.signInWithPassword({ email, password }));

export async function signUp(email, password, displayName) {
  const data = await wrap(supabase.auth.signUp({
    email, password,
    options: { data: { display_name: displayName || undefined }, emailRedirectTo: redirectTo() },
  }));
  // Почта уже занята: при включённом подтверждении Supabase не выдаёт ошибку,
  // а возвращает пользователя без identities (чтобы не раскрывать, кто зарегистрирован).
  if (data.user && !data.session && data.user.identities?.length === 0) {
    throw new Error('Эта почта уже зарегистрирована. Войди или сбрось пароль.');
  }
  if (!data.session) setPending(email);
  return { needsConfirm: !data.session };
}

// повторно отправить письмо подтверждения
export const resendConfirmation = (email) =>
  wrap(supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo() } }));

// ---------- статус «ждём подтверждения почты» (переживает перезагрузку) ----------
const PENDING_KEY = 'ss.pendingSignup';
export function pending() {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY));
    if (p && Date.now() - p.at < 24 * 3600e3) return p;   // ссылка Supabase живёт сутки
  } catch {}
  localStorage.removeItem(PENDING_KEY);
  return null;
}
function setPending(email) { localStorage.setItem(PENDING_KEY, JSON.stringify({ email, at: Date.now() })); }
export function clearPending() { localStorage.removeItem(PENDING_KEY); }

// ---------- защита от спама запросами (на стороне браузера) ----------
// Настоящие лимиты стоят в Supabase (Auth → Rate Limits); это — чтобы не упираться в них
// и не слать письма пачками. Время хранится в localStorage, перезагрузка не обнуляет.
const COOLDOWN = { email: 60, signin: 0 };
const cdKey = (action) => `ss.cooldown.${action}`;
export function cooldownLeft(action) {
  const until = Number(localStorage.getItem(cdKey(action)) || 0);
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}
function startCooldown(action, seconds) {
  localStorage.setItem(cdKey(action), String(Date.now() + seconds * 1000));
}
// после неудачных входов пауза растёт: 3 ошибки → 15 с, 4 → 30 с, 5 → 60 с …
const FAIL_KEY = 'ss.signinFails';
function signinFailed() {
  const n = Number(localStorage.getItem(FAIL_KEY) || 0) + 1;
  localStorage.setItem(FAIL_KEY, String(n));
  if (n >= 3) startCooldown('signin', Math.min(300, 15 * 2 ** (n - 3)));
}
// обёртка: проверяет паузу, выполняет запрос, ставит паузу
export async function guarded(action, fn) {
  const left = cooldownLeft(action);
  if (left) throw new Error(`Подожди ${left} с перед следующей попыткой.`);
  try {
    const r = await fn();
    if (action === 'signin') localStorage.removeItem(FAIL_KEY);
    if (COOLDOWN[action]) startCooldown(action, COOLDOWN[action]);
    return r;
  } catch (e) {
    if (action === 'signin') signinFailed();
    if (/слишком много попыток/i.test(e.message)) startCooldown(action, 120);
    throw e;
  }
}

export const signInWithProvider = (provider) =>
  wrap(supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirectTo() } }));

export const resetPassword = (email) =>
  wrap(supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() }));

export const updatePassword = (password) => wrap(supabase.auth.updateUser({ password }));

export async function signOut() {
  await supabase.auth.signOut();
}

const PROFILE_FIELDS = ['display_name', 'grade', 'interests', 'goals', 'locale'];
export async function saveProfile(patch) {
  if (!session) throw new Error('Нужно войти.');
  const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => PROFILE_FIELDS.includes(k)));
  const data = await wrap(supabase.from('profiles').update(clean).eq('id', session.user.id).select().single());
  profile = data;
  emit('PROFILE_UPDATED');
  return data;
}
