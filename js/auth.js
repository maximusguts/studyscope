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
  // session === null → нужно подтвердить почту
  return { needsConfirm: !data.session };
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
