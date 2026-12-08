// UI аккаунта: кнопка в шапке, отдельные страницы входа/регистрации, профиль (#/me).
// Маршруты: #/login  #/register  #/check-email  #/reset  #/new-password  #/me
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
export const AUTH_PAGES = ['login', 'register', 'check-email', 'reset', 'new-password'];
const MIN_PASSWORD = 8;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let els = {};
let timer = null;        // обратный отсчёт на кнопках
let notice = null;       // сообщение для следующей страницы {text, kind}

// куда вернуть после входа
const RETURN_KEY = 'ss.returnTo';
function rememberReturn() {
  const h = location.hash;
  const page = h.replace(/^#\/?/, '').split('/')[0];
  if (!AUTH_PAGES.includes(page)) sessionStorage.setItem(RETURN_KEY, h || '#/');
}
function goBackAfterAuth() {
  const to = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  location.hash = to && to !== '#/' ? to : '#/me';
}
const go = (page, msg) => { if (msg) notice = msg; location.hash = `#/${page}`; };

// ---------------------------------------------------------------------
export async function initAccount() {
  document.querySelector('.topbar').insertAdjacentHTML('beforeend', `
    <div class="account">
      <a id="account-btn" class="account-btn" href="#/login"></a>
      <div id="account-menu" class="account-menu" role="menu" hidden>
        <a href="#/me" role="menuitem">Мой профиль</a>
        <a href="#/admin" role="menuitem" data-admin-only hidden>База данных</a>
        <button data-account="signout" role="menuitem">Выйти</button>
      </div>
    </div>`);
  els = { btn: document.getElementById('account-btn'), menu: document.getElementById('account-menu') };

  els.btn.addEventListener('click', (e) => {
    if (!auth.user()) { rememberReturn(); return; }   // обычная ссылка на #/login
    e.preventDefault();
    els.menu.hidden = !els.menu.hidden;
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.account')) els.menu.hidden = true;
    const a = e.target.closest('[data-account="signout"]');
    if (a) { e.preventDefault(); els.menu.hidden = true; auth.signOut().then(() => { location.hash = '#/'; }); }
    const login = e.target.closest('a[href="#/login"], a[href="#/register"]');
    if (login && !login.closest('.auth-page')) rememberReturn();
  });
  addEventListener('hashchange', () => { els.menu.hidden = true; });

  renderButton();
  try { await auth.init(); } catch (e) { console.warn('[auth]', e); }
  renderButton();

  auth.onChange((event) => {
    renderButton();
    if (event === 'PASSWORD_RECOVERY') location.hash = '#/new-password';
  });

  // ошибка из ссылки в письме (например, ссылка устарела)
  const q = new URLSearchParams(location.search);
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const errText = q.get('error_description') || h.get('error_description');
  if (errText) {
    history.replaceState(null, '', location.pathname + '#/login');
    notice = { kind: 'error', text: /expired|invalid/i.test(errText)
      ? 'Ссылка из письма устарела или уже использована. Войди или запроси новую.' : errText };
  }
}

export const onChange = auth.onChange;

function renderButton() {
  const u = auth.user();
  const p = auth.currentProfile();
  if (!u) {
    els.btn.innerHTML = 'Войти'; els.btn.classList.remove('signed-in'); els.btn.title = '';
    els.btn.setAttribute('href', '#/login'); els.btn.removeAttribute('aria-haspopup');
    return;
  }
  const name = p?.display_name || u.email.split('@')[0];
  els.menu.querySelector('[data-admin-only]').hidden = p?.role !== 'admin';
  els.btn.classList.add('signed-in');
  els.btn.title = u.email;
  els.btn.setAttribute('href', '#/me'); els.btn.setAttribute('aria-haspopup', 'menu');
  els.btn.innerHTML = `<span class="avatar">${esc(name[0].toUpperCase())}</span><span class="account-name">${esc(name)}</span>`;
}

// ---------------------------------------------------------------------
// Страницы входа
// ---------------------------------------------------------------------
const field = (label, input, extra = '') => `<label class="auth-field"><span>${label}</span>${input}${extra}</label>`;
const pwInput = (name, autocomplete, id) => `<span class="pw-wrap">
    <input name="${name}" id="${id}" type="password" autocomplete="${autocomplete}" required>
    <button type="button" class="pw-toggle" data-pw="${id}" aria-label="Показать пароль" title="Показать пароль">👁</button></span>`;
const emailInput = (value = '') =>
  `<input name="email" type="email" autocomplete="username" inputmode="email" required value="${esc(value)}">`;

// Возвращает true, если маршрут обработан (иначе app.js покажет главную).
export async function renderAuthPage(container, page) {
  clearInterval(timer);
  const pend = auth.pending();
  // вошедшему пользователю страницы входа не нужны
  if (auth.user() && page !== 'new-password') { goBackAfterAuth(); return; }
  if (page === 'check-email' && !pend) { location.hash = '#/login'; return; }

  const msg = notice; notice = null;
  const msgHtml = `<p class="auth-msg ${msg?.kind || ''}" ${msg ? '' : 'hidden'} role="status">${esc(msg?.text || '')}</p>`;
  let html = '';

  if (page === 'login') {
    const prov = await auth.providers();
    html = `<h1>Вход</h1>
      <p class="auth-hint">Войди, чтобы сохранять прогресс и проходить тесты. Библиотека открыта и без аккаунта.</p>
      ${pend ? `<div class="auth-pending">Ждём подтверждения почты <b>${esc(pend.email)}</b>.
        <a href="#/check-email">Отправить письмо ещё раз</a></div>` : ''}
      ${prov.google ? '<button type="button" class="ctl-btn auth-provider" data-provider="google"><b>G</b> Войти через Google</button><div class="auth-or">или по почте</div>' : ''}
      <form data-form="login" novalidate>
        ${field('Почта', emailInput(pend?.email))}
        ${field('Пароль', pwInput('password', 'current-password', 'pw-login'))}
        ${msgHtml}
        <button class="ctl-btn primary auth-submit" data-cooldown="signin">Войти</button>
      </form>
      <p class="auth-switch"><a href="#/reset">Забыл пароль?</a></p>
      <p class="auth-switch">Нет аккаунта? <a href="#/register">Зарегистрироваться</a></p>`;
  } else if (page === 'register') {
    html = `<h1>Регистрация</h1>
      <p class="auth-hint">Аккаунт нужен для тестов, подбора слабых тем и рекомендаций.</p>
      <form data-form="register" novalidate>
        ${field('Как тебя зовут', '<input name="name" autocomplete="nickname" maxlength="60">')}
        ${field('Почта', emailInput(pend?.email), '<small class="auth-help">На неё придёт ссылка для подтверждения.</small>')}
        ${field('Пароль', pwInput('password', 'new-password', 'pw-new'),
          `<small class="auth-help pw-rule" data-rule>Минимум ${MIN_PASSWORD} символов, буквы и цифры.</small>`)}
        ${field('Повтори пароль', pwInput('password2', 'new-password', 'pw-new2'), '<small class="auth-help" data-match></small>')}
        ${msgHtml}
        <button class="ctl-btn primary auth-submit" data-cooldown="email">Создать аккаунт</button>
      </form>
      <p class="auth-switch">Уже есть аккаунт? <a href="#/login">Войти</a></p>`;
  } else if (page === 'check-email') {
    html = `<h1>Проверь почту</h1>
      <p>Мы отправили ссылку на <b>${esc(pend.email)}</b>. Открой её — и аккаунт подтвердится, а ты сразу войдёшь.</p>
      <p class="auth-hint">Письма нет? Проверь «Спам» и «Промоакции». Ссылка действует 24 часа.</p>
      ${msgHtml}
      <form data-form="resend"><button class="ctl-btn auth-submit" data-cooldown="email">Отправить письмо ещё раз</button></form>
      <p class="auth-switch"><a href="#/login">Я подтвердил — войти</a> · <a href="#" data-action-auth="change-email">Указать другую почту</a></p>`;
  } else if (page === 'reset') {
    html = `<h1>Сброс пароля</h1>
      <p class="auth-hint">Пришлём ссылку, по которой можно задать новый пароль.</p>
      <form data-form="reset" novalidate>
        ${field('Почта', emailInput(pend?.email))}
        ${msgHtml}
        <button class="ctl-btn primary auth-submit" data-cooldown="email">Отправить ссылку</button>
      </form>
      <p class="auth-switch"><a href="#/login">Вернуться ко входу</a></p>`;
  } else if (page === 'new-password') {
    if (!auth.user()) { notice = { kind: 'error', text: 'Открой ссылку из письма ещё раз — она нужна, чтобы сменить пароль.' }; location.hash = '#/reset'; return; }
    html = `<h1>Новый пароль</h1>
      <form data-form="new-password" novalidate>
        ${field('Новый пароль', pwInput('password', 'new-password', 'pw-rec'),
          `<small class="auth-help pw-rule" data-rule>Минимум ${MIN_PASSWORD} символов, буквы и цифры.</small>`)}
        ${field('Повтори пароль', pwInput('password2', 'new-password', 'pw-rec2'), '<small class="auth-help" data-match></small>')}
        ${msgHtml}
        <button class="ctl-btn primary auth-submit">Сохранить пароль</button>
      </form>`;
  }

  container.innerHTML = `<div class="term-page pane auth-page">${html}</div>`;
  bindAuthPage(container.querySelector('.auth-page'), page);
}

function passwordProblem(pw) {
  if (pw.length < MIN_PASSWORD) return `Пароль короче ${MIN_PASSWORD} символов.`;
  if (!/\d/.test(pw) || !/\p{L}/u.test(pw)) return 'Добавь в пароль и буквы, и цифры.';
  return null;
}

function bindAuthPage(root, page) {
  const form = root.querySelector('form');
  const btn = root.querySelector('.auth-submit');
  const show = (text, kind = 'error') => {
    const el = root.querySelector('.auth-msg');
    el.textContent = text; el.className = `auth-msg ${kind}`; el.hidden = false;
  };

  // показать/скрыть пароль
  root.addEventListener('click', (e) => {
    const t = e.target.closest('.pw-toggle');
    if (t) {
      const input = root.querySelector(`#${t.dataset.pw}`);
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      t.classList.toggle('on', !visible);
      t.setAttribute('aria-label', visible ? 'Показать пароль' : 'Скрыть пароль');
    }
    const p = e.target.closest('[data-provider]');
    if (p) auth.signInWithProvider(p.dataset.provider).catch((err) => show(err.message));
    if (e.target.closest('[data-action-auth="change-email"]')) { e.preventDefault(); auth.clearPending(); go('register'); }
  });

  // живые подсказки к паролю
  const pw = form?.querySelector('[name=password]'), pw2 = form?.querySelector('[name=password2]');
  const rule = root.querySelector('[data-rule]'), match = root.querySelector('[data-match]');
  const check = () => {
    if (rule && pw.value) { const bad = passwordProblem(pw.value); rule.classList.toggle('ok', !bad); }
    if (match && pw2.value) {
      const same = pw.value === pw2.value;
      match.textContent = same ? 'Пароли совпадают ✓' : 'Пароли не совпадают';
      match.className = `auth-help ${same ? 'ok' : 'bad'}`;
    }
  };
  pw?.addEventListener('input', check); pw2?.addEventListener('input', check);

  // обратный отсчёт на кнопке, если действие на паузе
  const label = btn?.textContent;
  const tick = () => {
    const left = btn?.dataset.cooldown ? auth.cooldownLeft(btn.dataset.cooldown) : 0;
    if (!btn) return;
    btn.disabled = left > 0 || btn.dataset.busy === '1';
    btn.textContent = left ? `${label} · ${left} с` : label;
  };
  clearInterval(timer); timer = setInterval(tick, 1000); tick();

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const f = Object.fromEntries(new FormData(form));
    const email = (f.email || '').trim();
    if ('email' in f && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show('Проверь адрес почты.');
    if (page === 'login' && !f.password) return show('Введи пароль.');
    if (page === 'register' || page === 'new-password') {
      const bad = passwordProblem(f.password);
      if (bad) return show(bad);
      if (f.password !== f.password2) return show('Пароли не совпадают.');
    }
    btn.dataset.busy = '1'; tick();
    try {
      if (page === 'login') {
        await auth.guarded('signin', () => auth.signIn(email, f.password));
        goBackAfterAuth();
      } else if (page === 'register') {
        const { needsConfirm } = await auth.guarded('email', () => auth.signUp(email, f.password, f.name?.trim()));
        if (needsConfirm) go('check-email'); else goBackAfterAuth();
      } else if (page === 'resend') {
        await auth.guarded('email', () => auth.resendConfirmation(auth.pending().email));
        show('Письмо отправлено ещё раз.', 'ok');
      } else if (page === 'check-email') {
        await auth.guarded('email', () => auth.resendConfirmation(auth.pending().email));
        show('Письмо отправлено ещё раз.', 'ok');
      } else if (page === 'reset') {
        await auth.guarded('email', () => auth.resetPassword(email));
        show(`Если ${email} зарегистрирована, на неё придёт ссылка для смены пароля.`, 'ok');
      } else if (page === 'new-password') {
        await auth.updatePassword(f.password);
        notice = { kind: 'ok', text: 'Пароль изменён.' };
        location.hash = '#/me';
      }
    } catch (err) {
      if (/не подтверждена/.test(err.message) && email) {
        // вход до подтверждения: запоминаем статус и предлагаем письмо ещё раз
        localStorage.setItem('ss.pendingSignup', JSON.stringify({ email, at: Date.now() }));
        return go('check-email', { kind: 'error', text: 'Почта ещё не подтверждена. Открой ссылку из письма или отправь его ещё раз.' });
      }
      show(err.message);
    } finally {
      btn.dataset.busy = ''; tick();
    }
  });
}

// сообщение «Пароль изменён» и т. п. на странице профиля
export function takeNotice() { const n = notice; notice = null; return n; }

// ---------------------------------------------------------------------
// Страница профиля
// ---------------------------------------------------------------------
export function renderProfilePage(container) {
  const u = auth.user();
  if (!u) {
    container.innerHTML = `<div class="term-page pane profile-page">
      <h1>Мой профиль</h1>
      <p>Войди или зарегистрируйся — тогда здесь появятся тесты, слабые темы и подборка уроков по твоим интересам.</p>
      <p class="picker-row"><a class="ctl-btn primary" href="#/login">Войти</a>
      <a class="ctl-btn" href="#/register">Регистрация</a></p></div>`;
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
    ${(() => { const n = takeNotice(); return n ? `<p class="auth-msg ${n.kind}">${esc(n.text)}</p>` : ''; })()}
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
