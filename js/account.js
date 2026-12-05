// UI аккаунта: кнопка в шапке, окно входа/регистрации, страница профиля (#/me).
import * as auth from './auth.js';
import * as data from './data.js';

// Интересы студента — слаги хранятся в profiles.interests и пойдут в рекомендации.
export const INTERESTS = [
  ['physics', 'Физика'], ['chemistry', 'Химия'], ['biology', 'Биология'], ['math', 'Математика'],
  ['astronomy', 'Космос и астрономия'], ['engineering', 'Инженерия и конструкции'],
  ['programming', 'Программирование'], ['ecology', 'Экология'], ['medicine', 'Медицина'],
  ['electronics', 'Электроника'], ['earth', 'Науки о Земле'], ['history-of-science', 'История науки'],
];
const ROLE_LABEL = { student: 'Студент', editor: 'Редактор', admin: 'Администратор' };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let els = {};
let mode = 'signin';
let lastEmail = '';

// ---------------------------------------------------------------------
export async function initAccount() {
  document.querySelector('.topbar').insertAdjacentHTML('beforeend', `
    <div class="account">
      <button id="account-btn" class="account-btn" aria-haspopup="menu"></button>
      <div id="account-menu" class="account-menu" role="menu" hidden>
        <a href="#/me" role="menuitem">Мой профиль</a>
        <button data-account="signout" role="menuitem">Выйти</button>
      </div>
    </div>`);
  document.body.insertAdjacentHTML('beforeend', `
    <div id="auth-overlay" class="overlay" hidden>
      <div class="auth-box" role="dialog" aria-modal="true" aria-label="Вход"></div>
    </div>`);
  els = {
    btn: document.getElementById('account-btn'), menu: document.getElementById('account-menu'),
    overlay: document.getElementById('auth-overlay'), box: document.querySelector('#auth-overlay .auth-box'),
  };

  els.btn.addEventListener('click', () => {
    if (!auth.user()) return openAuth('signin');
    els.menu.hidden = !els.menu.hidden;
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.account')) els.menu.hidden = true;
    const a = e.target.closest('[data-account]');
    if (!a) return;
    e.preventDefault();
    const act = a.dataset.account;
    if (act === 'signout') { els.menu.hidden = true; auth.signOut(); }
    else if (act === 'close') closeAuth();
    else openAuth(act); // signin | signup | reset
  });
  addEventListener('hashchange', () => { els.menu.hidden = true; });
  els.overlay.addEventListener('mousedown', (e) => { if (e.target === els.overlay) closeAuth(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !els.overlay.hidden) closeAuth(); });
  els.box.addEventListener('submit', onSubmit);
  els.box.addEventListener('click', async (e) => {
    const p = e.target.closest('[data-provider]');
    if (!p) return;
    try { await auth.signInWithProvider(p.dataset.provider); } catch (err) { showMsg(err.message, 'error'); }
  });

  renderButton();
  try { await auth.init(); } catch (e) { console.warn('[auth]', e); }
  renderButton();

  auth.onChange((event) => {
    renderButton();
    if (event === 'PASSWORD_RECOVERY') openAuth('recovery');
    else if (event === 'SIGNED_IN' && !els.overlay.hidden && mode !== 'recovery') closeAuth();
  });

  // ошибка из ссылки в письме (например, ссылка устарела)
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const errText = q.get('error_description') || h.get('error_description');
  if (errText) {
    history.replaceState(null, '', location.pathname + '#/');
    openAuth('signin');
    showMsg(/expired|invalid/i.test(errText) ? 'Ссылка из письма устарела или уже использована. Войди или запроси новую.' : errText, 'error');
  }
}

export const onChange = auth.onChange;

function renderButton() {
  const u = auth.user();
  const p = auth.currentProfile();
  if (!u) { els.btn.innerHTML = 'Войти'; els.btn.classList.remove('signed-in'); els.btn.title = ''; return; }
  const name = p?.display_name || u.email.split('@')[0];
  els.btn.classList.add('signed-in');
  els.btn.title = u.email;
  els.btn.innerHTML = `<span class="avatar">${esc(name[0].toUpperCase())}</span><span class="account-name">${esc(name)}</span>`;
}

// ---------------------------------------------------------------------
// Окно входа
// ---------------------------------------------------------------------
export async function openAuth(m = 'signin') {
  mode = m;
  els.menu.hidden = true;
  els.overlay.hidden = false;
  document.body.classList.add('modal-open');
  els.box.innerHTML = await authHtml(m);
  els.box.querySelector('input')?.focus();
}
function closeAuth() {
  els.overlay.hidden = true;
  document.body.classList.remove('modal-open');
}
function showMsg(text, kind = 'info') {
  const el = els.box.querySelector('.auth-msg');
  if (el) { el.textContent = text; el.className = `auth-msg ${kind}`; el.hidden = false; }
}

async function authHtml(m) {
  const close = '<button type="button" class="auth-close" data-account="close" aria-label="Закрыть">×</button>';
  const email = `<label>Почта<input name="email" type="email" autocomplete="email" required value="${esc(lastEmail)}"></label>`;
  const msg = '<p class="auth-msg" hidden></p>';
  if (m === 'reset') return `${close}<form data-form="reset"><h2>Сброс пароля</h2>
    <p class="auth-hint">Пришлём ссылку, по которой можно задать новый пароль.</p>
    ${email}${msg}<button class="ctl-btn primary auth-submit">Отправить ссылку</button>
    <p class="auth-switch"><a href="#" data-account="signin">Вернуться ко входу</a></p></form>`;
  if (m === 'recovery') return `${close}<form data-form="recovery"><h2>Новый пароль</h2>
    <label>Пароль<input name="password" type="password" autocomplete="new-password" minlength="6" required></label>
    ${msg}<button class="ctl-btn primary auth-submit">Сохранить</button></form>`;
  if (m === 'sent') return `${close}<div class="auth-sent"><h2>Проверь почту</h2>
    <p>Мы отправили письмо на <b>${esc(lastEmail)}</b>. Открой ссылку из него — и ты внутри.</p>
    <p class="auth-hint">Письма нет? Проверь «Спам». Ссылка действует ограниченное время.</p>
    <button class="ctl-btn" data-account="signin">Ко входу</button></div>`;

  const signup = m === 'signup';
  const prov = await auth.providers();
  const social = prov.google
    ? `<button type="button" class="ctl-btn auth-provider" data-provider="google"><b>G</b> Продолжить с Google</button><div class="auth-or">или</div>` : '';
  return `${close}<form data-form="${m}">
    <div class="auth-tabs" role="tablist">
      <button type="button" role="tab" class="${signup ? '' : 'active'}" data-account="signin">Вход</button>
      <button type="button" role="tab" class="${signup ? 'active' : ''}" data-account="signup">Регистрация</button>
    </div>
    <p class="auth-hint">${signup
      ? 'Аккаунт нужен для тестов, подбора слабых тем и рекомендаций. Библиотека открыта и без него.'
      : 'Войди, чтобы сохранять прогресс и проходить тесты.'}</p>
    ${social}
    ${signup ? '<label>Как тебя зовут<input name="name" autocomplete="nickname" maxlength="60"></label>' : ''}
    ${email}
    <label>Пароль<input name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="6" required></label>
    ${msg}
    <button class="ctl-btn primary auth-submit">${signup ? 'Создать аккаунт' : 'Войти'}</button>
    ${signup ? '' : '<p class="auth-switch"><a href="#" data-account="reset">Забыл пароль?</a></p>'}
  </form>`;
}

async function onSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const f = Object.fromEntries(new FormData(form));
  if (f.email) lastEmail = f.email.trim();
  const btn = form.querySelector('.auth-submit');
  btn.disabled = true;
  try {
    const kind = form.dataset.form;
    if (kind === 'signin') { await auth.signIn(lastEmail, f.password); closeAuth(); }
    else if (kind === 'signup') {
      const { needsConfirm } = await auth.signUp(lastEmail, f.password, f.name?.trim());
      if (needsConfirm) openAuth('sent');
      else { closeAuth(); location.hash = '#/me'; }
    } else if (kind === 'reset') { await auth.resetPassword(lastEmail); openAuth('sent'); }
    else if (kind === 'recovery') { await auth.updatePassword(f.password); closeAuth(); location.hash = '#/me'; }
  } catch (err) {
    showMsg(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

// ---------------------------------------------------------------------
// Страница профиля
// ---------------------------------------------------------------------
export function renderProfilePage(container) {
  const u = auth.user();
  if (!u) {
    container.innerHTML = `<div class="term-page pane profile-page">
      <h1>Мой профиль</h1>
      <p>Войди или зарегистрируйся — тогда здесь появятся тесты, слабые темы и подборка уроков по твоим интересам.</p>
      <p class="picker-row"><button class="ctl-btn primary" data-account="signin">Войти</button>
      <button class="ctl-btn" data-account="signup">Регистрация</button></p></div>`;
    return;
  }
  const p = auth.currentProfile() || {};
  const interests = new Set(p.interests || []);
  const grades = Array.from({ length: 11 }, (_, i) => i + 1);
  container.innerHTML = `<div class="term-page pane profile-page">
    <div class="profile-head">
      <span class="avatar big">${esc((p.display_name || u.email)[0].toUpperCase())}</span>
      <div><h1>${esc(p.display_name || 'Мой профиль')}</h1>
      <p class="ctl-hint">${esc(u.email)} · <span class="chip">${ROLE_LABEL[p.role] || 'Студент'}</span></p></div>
    </div>
    <form id="profile-form" class="profile-form">
      <label>Имя<input name="display_name" maxlength="60" value="${esc(p.display_name)}"></label>
      <label>Класс
        <select name="grade"><option value="">Не указан / не школьник</option>
          ${grades.map((g) => `<option value="${g}" ${p.grade === g ? 'selected' : ''}>${g} класс</option>`).join('')}
        </select></label>
      <fieldset><legend>Что тебе интересно</legend>
        <div class="interest-grid">${INTERESTS.map(([id, label]) => `
          <label class="interest"><input type="checkbox" name="interests" value="${id}" ${interests.has(id) ? 'checked' : ''}><span>${label}</span></label>`).join('')}
        </div></fieldset>
      <label>Чего хочешь достичь
        <textarea name="goals" rows="3" maxlength="1000" placeholder="Например: подтянуть химию к НМТ, понять, как считают мосты…">${esc(p.goals)}</textarea></label>
      <label>Язык материалов
        <select name="locale">
          <option value="uk" ${p.locale !== 'ru' ? 'selected' : ''}>Українська</option>
          <option value="ru" ${p.locale === 'ru' ? 'selected' : ''}>Русский</option>
        </select></label>
      <div class="profile-actions"><button class="ctl-btn primary">Сохранить</button><span class="profile-status" aria-live="polite"></span></div>
    </form>
    <h2 class="section-label">Мои слабые темы</h2>
    <p class="ctl-hint">Появятся после первых тестов в уроках.</p>
    <h2 class="section-label">Рекомендуем</h2>
    <div class="profile-recs">${recommendations(p)}</div>
  </div>`;
  container.querySelector('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const status = e.target.querySelector('.profile-status');
    status.textContent = 'Сохраняю…'; status.className = 'profile-status';
    try {
      await auth.saveProfile({
        display_name: fd.get('display_name').trim() || null,
        grade: fd.get('grade') ? Number(fd.get('grade')) : null,
        interests: fd.getAll('interests'),
        goals: fd.get('goals').trim() || null,
        locale: fd.get('locale'),
      });
      renderProfilePage(container);
      const s = container.querySelector('.profile-status');
      s.textContent = 'Сохранено ✓'; s.className = 'profile-status ok';
    } catch (err) {
      status.textContent = err.message; status.className = 'profile-status error';
    }
  });
}

// Простые рекомендации, пока нет тестов: курсы по выбранным предметам и классу.
function recommendations(p) {
  const subjByTitle = { 'Хімія': 'chemistry', 'Химия': 'chemistry', 'Фізика': 'physics', 'Физика': 'physics' };
  const wanted = new Set(p.interests || []);
  if (wanted.has('engineering')) wanted.add('physics');
  const list = data.courses()
    .map((c) => ({ c, score: (wanted.has(subjByTitle[c.subject]) ? 2 : 0) +
      (p.grade && c.lessons.some((l) => (l.topics || []).some((t) => data.topic(t)?.grade === p.grade)) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score);
  return list.map(({ c, score }) => `<a class="rec" href="#/${c.id}">
      <b>${esc(c.title)}</b><span class="ctl-hint">${score ? 'по твоим интересам' : c.subject}</span></a>`).join('');
}
