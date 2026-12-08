// StudyScope — точка входа: маршруты, уроки, панель чтения, поиск, выбор источника.
import { marked } from 'marked';
import * as data from './data.js';
import { WIKI_RE } from './data.js';
import { loadScene } from './scenes/index.js';
import { createUI } from './ui.js';
import { renderAdminPage } from './admin.js';
import { initAccount, renderProfilePage, renderAuthPage, AUTH_PAGES, onChange as onAccountChange } from './account.js';

const $ = (sel) => document.querySelector(sel);
const els = {
  home: $('#home'), courseList: $('#course-list'), workspace: $('#workspace'),
  nav: $('#lesson-nav'), viewport: $('#viewport'), controls: $('#controls'), sceneError: $('#scene-error'),
  readerBar: $('.reader-bar'), body: $('#reader-body'), courseSelect: $('#course-select'),
  toggleNav: $('#toggle-nav'), popover: $('#popover'), picker: $('#link-picker'),
  overlay: $('#search-overlay'), searchInput: $('#search-input'), searchResults: $('#search-results'),
  openSearch: $('#open-search'),
};

const state = {
  course: null, lesson: null,
  scene: null, sceneToken: 0,
  readerStack: [],   // история панели чтения: [{view, arg}]
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// =====================================================================
// Markdown
//   [[slug]] / [[slug|текст]]              — ссылка на термин (выбор источника)
//   [[scene:highlight:O|текст]]            — подсветить часть модели
//   [[scene:set:length=2|текст]]           — поменять параметр модели
// =====================================================================
const SCENE_RE = /\[\[scene:(highlight|set):([^|\]]+)\|([^\]]+)\]\]/g;
function renderMarkdown(md) {
  const html = md
    .replace(SCENE_RE, (_, action, arg, label) =>
      `<a href="#" class="scene-link" data-scene-action="${action}" data-arg="${esc(arg)}">${label}</a>`)
    .replace(WIKI_RE, (_, slug, label) => {
      const t = data.term(slug);
      return `<a href="#" class="wiki-link${t ? '' : ' missing'}" data-term="${slug}">${label || t?.title || slug}</a>`;
    });
  return marked.parse(html);
}

// =====================================================================
// Маршруты:  #/  |  #/курс  |  #/курс/урок  |  #/term/slug  |  #/me  |  #/login, #/register, …
// =====================================================================
async function route() {
  closePicker(); hidePopover(); closeSearch();
  const [, a, b] = location.hash.replace(/^#/, '').split('/');
  if (a === 'term' && b) return showTermPage(b);
  if (a === 'me') return showProfile();
  if (a === 'admin') return showAdmin();
  if (AUTH_PAGES.includes(a)) return showAuthPage(a);
  const course = data.course(a);
  if (!course) return showHome();
  const lesson = course.lessons.find((l) => l.id === b) || course.lessons[0];
  if (lesson.id !== b) history.replaceState(null, '', `#/${course.id}/${lesson.id}`);
  await showLesson(course, lesson);
}

function setChrome(mode) {
  els.home.hidden = mode === 'workspace';
  els.workspace.hidden = mode !== 'workspace';
  els.courseSelect.hidden = els.toggleNav.hidden = mode !== 'workspace';
  document.body.classList.remove('nav-open');
  els.home.classList.remove('admin-mode');
}

// ---------- главная ----------
function showHome() {
  disposeScene();
  state.course = state.lesson = null;
  setChrome('home');
  els.home.classList.remove('term-mode');
  document.title = 'StudyScope';
  els.courseList.innerHTML = data.courses().map((c) => `
    <a class="course-card" href="#/${c.id}" style="--card-color:${c.color || 'var(--accent)'}">
      <div class="course-meta"><span class="chip">${c.subject}</span><span>${c.level || ''}</span></div>
      <h2>${c.title}</h2>
      <p>${c.description}</p>
      <div class="course-meta"><span>${c.lessons.length} ${plural(c.lessons.length, 'урок', 'урока', 'уроков')}</span></div>
    </a>`).join('');
}

// статья глоссария как отдельная страница (из поиска на главной)
async function showTermPage(slug) {
  disposeScene();
  state.course = state.lesson = null;
  setChrome('home');
  els.home.classList.add('term-mode');
  const t = data.term(slug);
  document.title = `${t?.title || slug} — StudyScope`;
  els.courseList.innerHTML = `<div class="term-page pane">${await termHtml(slug, { back: false })}</div>`;
  fillTermExtras(els.courseList, slug);
}

// профиль студента
function showProfile() {
  disposeScene();
  state.course = state.lesson = null;
  setChrome('home');
  els.home.classList.add('term-mode');
  document.title = 'Мой профиль — StudyScope';
  renderProfilePage(els.courseList);
}

// отладка базы (только admin)
function showAdmin() {
  disposeScene();
  state.course = state.lesson = null;
  setChrome('home');
  els.home.classList.add('term-mode', 'admin-mode');
  document.title = 'База данных — StudyScope';
  renderAdminPage(els.courseList);
}

// вход, регистрация, сброс пароля — отдельные страницы
function showAuthPage(page) {
  disposeScene();
  state.course = state.lesson = null;
  setChrome('home');
  els.home.classList.add('term-mode');
  const titles = { login: 'Вход', register: 'Регистрация', 'check-email': 'Проверь почту', reset: 'Сброс пароля', 'new-password': 'Новый пароль' };
  document.title = `${titles[page]} — StudyScope`;
  renderAuthPage(els.courseList, page);
}

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// ---------- урок ----------
async function showLesson(course, lesson) {
  setChrome('workspace');
  const courseChanged = state.course !== course;
  state.course = course;
  state.lesson = lesson;
  document.title = `${lesson.title} — StudyScope`;
  els.courseSelect.value = course.id;
  if (courseChanged) renderNav();
  els.nav.querySelectorAll('.lesson-link').forEach((a) => a.classList.toggle('active', a.dataset.id === lesson.id));
  mountScene(lesson);
  state.readerStack = [];
  await openView('lesson', null, { push: false });
}

function renderNav() {
  const c = state.course;
  els.nav.innerHTML = `<h3>${c.title}</h3>` + c.lessons.map((l, i) => `
    <a class="lesson-link" data-id="${l.id}" href="#/${c.id}/${l.id}">
      <span class="lesson-num">${i + 1}</span><span>${l.title}</span>
    </a>`).join('');
}

// =====================================================================
// Панель чтения: урок / глоссарий / источники / статья / Википедия
// =====================================================================
async function openView(view, arg, { push = true } = {}) {
  closePicker(); hidePopover();
  if (push) state.readerStack.push({ view, arg });
  else state.readerStack = [{ view, arg }];
  const tab = ['lesson', 'glossary', 'sources'].includes(view) ? view : null;
  els.readerBar.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.view === tab));

  const lesson = state.lesson;
  let html = '';
  if (view === 'lesson') html = await lessonHtml();
  else if (view === 'glossary') html = glossaryHtml();
  else if (view === 'sources') html = await sourcesHtml();
  else if (view === 'term') html = await termHtml(arg, { back: true });
  else if (view === 'external') html = await externalHtml(arg);
  if (state.lesson !== lesson) return;
  els.body.innerHTML = html;
  els.body.scrollTop = 0;
  if (view === 'glossary') bindGlossaryFilter();
  if (view === 'term') fillTermExtras(els.body, arg);
  if (view === 'external' && arg.withArticle) fillTermExtras(els.body, arg.slug);
}

function backButton() {
  const prev = state.readerStack.at(-2);
  if (!prev) return '<button class="text-btn" data-action="view" data-view="lesson">← К уроку</button>';
  const label = { lesson: 'К уроку', glossary: 'Глоссарий', sources: 'Источники' }[prev.view] || 'Назад';
  return `<button class="text-btn" data-action="back">← ${label}</button>`;
}

async function lessonHtml() {
  const { course, lesson } = state;
  const md = await data.lessonBody(course.id, lesson.id);
  const topics = (lesson.topics || []).map(data.topic).filter(Boolean);
  const chips = topics.length ? `<div class="topic-chips">${topics.map((t) =>
    `<span class="chip" title="Тема шкільної програми${t.status === 'draft' ? ' (чернетка, не звірено)' : ''}">${data.subject(t.subject)?.title || ''}, ${t.grade} кл. · ${t.title}</span>`).join('')}</div>` : '';
  if (!md) return `<h1>${lesson.title}</h1><p class="ctl-hint">Текст урока пока не написан.</p>`;
  const i = course.lessons.indexOf(lesson);
  const prev = course.lessons[i - 1], next = course.lessons[i + 1];
  return `${chips}<div class="prose">${renderMarkdown(md)}</div>
    <p class="lesson-nav-foot">
      <span>${prev ? `<a href="#/${course.id}/${prev.id}">← ${prev.title}</a>` : ''}</span>
      <span>${next ? `<a href="#/${course.id}/${next.id}">${next.title} →</a>` : ''}</span></p>`;
}

function glossaryHtml() {
  const all = Object.entries(data.terms()).sort((a, b) => a[1].title.localeCompare(b[1].title, 'ru'));
  return `<div class="prose"><h1>Глоссарий</h1></div>
    <input class="wiki-search" type="search" placeholder="Фильтр по терминам…" aria-label="Фильтр по терминам">
    <div id="lesson-terms"></div>
    <ul class="glossary-list">${all.map(([slug, t]) =>
      `<li data-title="${esc(t.title.toLowerCase())}"><a href="#" class="wiki-link" data-term="${slug}">${t.title}</a></li>`).join('')}</ul>`;
}

async function bindGlossaryFilter() {
  const input = els.body.querySelector('.wiki-search');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    els.body.querySelectorAll('.glossary-list li').forEach((li) => { li.hidden = q && !li.dataset.title.includes(q); });
  });
  // термины текущего урока — наверху
  const md = await data.lessonBody(state.course.id, state.lesson.id);
  const slugs = [...new Set([...(md || '').matchAll(WIKI_RE)].map((m) => m[1]))].filter(data.term);
  const box = els.body.querySelector('#lesson-terms');
  if (box && slugs.length) {
    box.innerHTML = `<h4 class="section-label">В этом уроке</h4><p class="term-cloud">${slugs.map((s) =>
      `<a href="#" class="wiki-link" data-term="${s}">${data.term(s).title}</a>`).join('')}</p><h4 class="section-label">Все термины</h4>`;
  }
}

async function sourcesHtml() {
  const { lesson } = state;
  const md = await data.lessonBody(state.course.id, lesson.id);
  const slugs = [...new Set([...(md || '').matchAll(WIKI_RE)].map((m) => m[1]))].filter(data.term);
  const topics = (lesson.topics || []).map(data.topic).filter(Boolean);
  return `<div class="prose"><h1>Источники</h1>
    <p class="ctl-hint">Где ещё почитать по теме урока «${lesson.title}».</p>
    ${topics.length ? `<h2>Шкільна програма</h2><ul>${topics.map((t) =>
      `<li>${data.subject(t.subject)?.title}, ${t.grade} клас — <b>${t.title}</b>${t.status === 'draft' ? ' <span class="ctl-hint">(чернетка)</span>' : ''}</li>`).join('')}</ul>
      <p><a href="https://imzo.gov.ua/model-ni-navchal-ni-prohramy/pryrodnycha-osvitnia-haluz/" target="_blank" rel="noopener">Модельні програми природничої галузі (ІМЗО) ↗</a><br>
      <a href="https://mon.gov.ua/osvita-2/zagalna-serednya-osvita/osvitni-programi" target="_blank" rel="noopener">Освітні програми МОН ↗</a></p>` : ''}
    <h2>Термины урока во внешних источниках</h2></div>
    <table class="sources-table"><tbody>${slugs.map((s) => `<tr>
      <td><a href="#" class="wiki-link" data-term="${s}">${data.term(s).title}</a></td>
      ${data.externalSources(s).map((src) => `<td><a href="#" data-action="external" data-slug="${s}" data-src="${src.id}">${src.label}</a></td>`).join('')}
    </tr>`).join('')}</tbody></table>`;
}

async function termHtml(slug, { back }) {
  const md = await data.termBody(slug);
  const body = md ? renderMarkdown(md)
    : `<h1>${slug}</h1><p>На платформе статьи пока нет. Создай <code>content/wiki/${slug}.md</code> и запись в <code>content/wiki/index.json</code>.</p>`;
  return `<div class="reader-head">${back ? backButton() : '<a class="text-btn" href="#/">← На главную</a>'}
      <span class="crumbs">Статья платформы</span></div>
    <div class="prose">${body}</div>
    <div class="ext-block">
      <h4 class="section-label">Другие источники</h4>
      <div class="source-buttons">${data.externalSources(slug).map((s) =>
        `<button class="ctl-btn" data-action="inline-wiki" data-slug="${slug}" data-src="${s.id}">${s.label}</button>`).join('')}</div>
      <div class="inline-wiki"></div>
    </div>
    <div class="mentions"></div>`;
}

// упоминания + (опционально) Википедия под статьёй
async function fillTermExtras(root, slug) {
  const list = await data.mentionsOf(slug);
  const box = root.querySelector('.mentions');
  if (!box) return;
  if (!list.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<h4 class="section-label">Упоминания на платформе · ${list.length}</h4>${list.map((m) => `
    <a class="mention" ${m.kind === 'lesson' ? `href="${m.href}"` : `href="#" data-term="${m.slug}"`}>
      <span class="mention-title">${m.kind === 'lesson' ? '📘' : '📖'} ${m.title} <span class="ctl-hint">· ${m.context}</span></span>
      <span class="mention-snippet">${esc(m.snippet)}</span>
    </a>`).join('')}`;
}

async function externalHtml({ slug, src }) {
  const s = data.externalSources(slug).find((x) => x.id === src);
  const w = await data.wikipediaSummary(s.lang, s.title);
  return `<div class="reader-head">${backButton()}<span class="crumbs">${s.label}</span></div>
    ${wikiCard(w, s)}
    ${data.term(slug) ? `<p><button class="ctl-btn" data-action="term" data-slug="${slug}">Статья на платформе: ${data.term(slug).title}</button></p>` : ''}
    <div class="mentions"></div>`;
}

function wikiCard(w, s) {
  return `<div class="wiki-card">
    ${w.thumb ? `<img src="${w.thumb}" alt="" loading="lazy">` : ''}
    <h2>${esc(w.title)}</h2>
    ${w.extract ? `<p>${esc(w.extract)}</p>` : `<p class="ctl-hint">Не удалось получить краткое содержание — открой поиск в источнике.</p>`}
    <a href="${w.url}" target="_blank" rel="noopener">${w.extract ? 'Читать полностью' : 'Искать'} — ${s.label} ↗</a>
  </div>`;
}

// =====================================================================
// Выбор источника по клику на ссылку
// =====================================================================
async function openPicker(link) {
  hidePopover();
  const slug = link.dataset.term;
  const t = data.term(slug);
  const sources = data.externalSources(slug);
  els.picker.innerHTML = `
    <div class="picker-head"><b>${t?.title || link.textContent}</b><button class="icon-btn small" data-action="close-picker" aria-label="Закрыть">✕</button></div>
    <div class="picker-section">
      <div class="section-label">На платформе</div>
      ${t ? `<p class="picker-preview">…</p>
        <div class="picker-row">
          <button class="ctl-btn primary" data-action="term" data-slug="${slug}">Открыть статью</button>
          <button class="ctl-btn" data-action="both" data-slug="${slug}" data-src="${sources[0].id}">Статья + Вікіпедія</button>
        </div>
        <div class="picker-mentions ctl-hint">Ищу упоминания…</div>`
      : '<p class="ctl-hint">Статьи пока нет — загляни во внешние источники.</p>'}
    </div>
    <div class="picker-section">
      <div class="section-label">Внешние источники</div>
      <div class="picker-row">${sources.map((s) =>
        `<button class="ctl-btn" data-action="external" data-slug="${slug}" data-src="${s.id}">${s.label}</button>`).join('')}</div>
    </div>`;
  els.picker.hidden = false;
  pickerOpenedAt = performance.now();
  placeNear(els.picker, link);

  if (!t) return;
  const md = await data.termBody(slug);
  const first = (md || '').split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('#')) || '';
  const prev = els.picker.querySelector('.picker-preview');
  if (prev) prev.textContent = data.plainText(first).slice(0, 200) + (first.length > 200 ? '…' : '');
  const mentions = (await data.mentionsOf(slug)).filter((m) => !(state.lesson && m.href === `#/${state.course.id}/${state.lesson.id}`));
  const mbox = els.picker.querySelector('.picker-mentions');
  if (!mbox) return;
  mbox.innerHTML = mentions.length
    ? `Упоминается ещё в ${mentions.length}: ${mentions.slice(0, 4).map((m) => m.kind === 'lesson'
      ? `<a href="${m.href}">${m.title}</a>` : `<a href="#" data-term="${m.slug}" data-direct="1">${m.title}</a>`).join(', ')}${mentions.length > 4 ? '…' : ''}`
    : 'Больше нигде на платформе не упоминается.';
  placeNear(els.picker, link);
}
let pickerOpenedAt = 0;
function closePicker() { els.picker.hidden = true; }

function placeNear(box, anchor) {
  const r = anchor.getBoundingClientRect();
  const bw = box.offsetWidth, bh = box.offsetHeight;
  const left = Math.min(Math.max(8, r.left - 20), innerWidth - bw - 8);
  let top = r.bottom + 8;
  if (top + bh > innerHeight - 8) top = Math.max(8, r.top - bh - 8);
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
}

// превью при наведении (до клика)
let hoverTimer = null;
async function showPopover(link) {
  const slug = link.dataset.term;
  if (!data.term(slug) || !els.picker.hidden) return;
  const md = await data.termBody(slug);
  if (!md || !link.matches(':hover') || !els.picker.hidden) return;
  const first = md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('#')) || '';
  const plain = data.plainText(first);
  els.popover.innerHTML = `<b>${data.term(slug).title}</b><p>${esc(plain.slice(0, 240))}${plain.length > 240 ? '…' : ''}</p><p class="popover-hint">Нажми, чтобы выбрать источник</p>`;
  els.popover.hidden = false;
  placeNear(els.popover, link);
}
function hidePopover() { clearTimeout(hoverTimer); els.popover.hidden = true; }

// =====================================================================
// Поиск поверх урока
// =====================================================================
let searchSel = 0, searchItems = [];
function openSearch() {
  els.overlay.hidden = false;
  document.body.classList.add('modal-open');
  els.searchInput.value = '';
  renderSearch([]);
  data.contentIndex(); // прогрев индекса
  requestAnimationFrame(() => els.searchInput.focus());
}
function closeSearch() { els.overlay.hidden = true; document.body.classList.remove('modal-open'); }

async function runSearch() {
  const q = els.searchInput.value;
  const res = await data.search(q);
  if (els.searchInput.value !== q) return;
  renderSearch(res, q);
}

function renderSearch(res, q = '') {
  searchItems = res; searchSel = 0;
  if (!q.trim()) {
    els.searchResults.innerHTML = `<div class="search-empty">Начни вводить: «угол», «маятник», «связь», «8 клас»…</div>`;
    return;
  }
  if (!res.length) { els.searchResults.innerHTML = `<div class="search-empty">Ничего не найдено по «${esc(q)}»</div>`; return; }
  const groups = { lesson: 'Уроки', term: 'Глоссарий', topic: 'Темы шкільної програми' };
  let html = '', idx = 0;
  const best = (k) => Math.max(0, ...res.filter((r) => r.kind === k).map((r) => r.score));
  for (const kind of ['lesson', 'term', 'topic'].sort((a, b) => best(b) - best(a))) {
    const items = res.filter((r) => r.kind === kind);
    if (!items.length) continue;
    html += `<div class="search-group">${groups[kind]}</div>`;
    for (const r of items) {
      r._i = idx++;
      const extra = r.kind === 'topic' ? (r.lessonsCount ? `${r.lessonsCount} ${plural(r.lessonsCount, 'урок', 'урока', 'уроков')}` : 'уроков пока нет') : esc(r.snippet);
      html += `<button class="search-item" data-i="${r._i}">
        <span class="search-title">${highlight(r.title, q)} <span class="ctl-hint">· ${esc(r.context)}</span></span>
        <span class="search-snippet">${r.kind === 'topic' ? extra : highlight(extra, q, true)}</span></button>`;
    }
  }
  searchItems = res.slice().sort((a, b) => a._i - b._i);
  els.searchResults.innerHTML = html;
  markSel();
}

function highlight(text, q, escaped = false) {
  let s = escaped ? text : esc(text);
  for (const w of q.trim().split(/\s+/).filter((x) => x.length > 1)) {
    s = s.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>');
  }
  return s;
}
function markSel() {
  els.searchResults.querySelectorAll('.search-item').forEach((b) => b.classList.toggle('sel', Number(b.dataset.i) === searchSel));
  els.searchResults.querySelector('.search-item.sel')?.scrollIntoView({ block: 'nearest' });
}
function chooseResult(r) {
  if (!r) return;
  closeSearch();
  if (r.kind === 'lesson') location.hash = r.href;
  else if (r.kind === 'term') {
    if (state.lesson) openView('term', r.slug); else location.hash = `#/term/${r.slug}`;
  } else if (r.kind === 'topic' && r.href) location.hash = r.href;
}

// =====================================================================
// Визуализация
// =====================================================================
function disposeScene() {
  state.sceneToken++;
  try { state.scene?.dispose?.(); } catch (e) { console.error(e); }
  state.scene = null;
  els.viewport.innerHTML = '';
  els.controls.innerHTML = '';
  els.sceneError.hidden = true;
}

async function mountScene(lesson) {
  disposeScene();
  const token = state.sceneToken;
  try {
    const mod = await loadScene(lesson.scene);
    if (token !== state.sceneToken) return;
    const ui = createUI(els.controls);
    state.scene = mod.mount(els.viewport, lesson.params || {}, ui, { openWiki: (slug) => openView('term', slug) });
    const head = document.createElement('button');
    head.className = 'controls-toggle';
    head.textContent = 'Параметры';
    head.addEventListener('click', () => els.controls.classList.toggle('collapsed'));
    els.controls.prepend(head);
    els.controls.classList.toggle('collapsed', els.viewport.clientWidth < 640);
  } catch (err) {
    console.error(err);
    els.sceneError.hidden = false;
    els.sceneError.textContent = `Не удалось загрузить визуализацию «${lesson.scene}»: ${err.message}`;
  }
}

// Действия из текста урока (и в будущем — от ИИ-ассистента).
function sceneAction(action, arg, { transient = false } = {}) {
  const api = state.scene?.api;
  if (!api) return;
  if (action === 'highlight') api.highlight(arg, { duration: transient ? 0 : 2500 });
  else if (action === 'set') {
    for (const pair of arg.split(',')) {
      const [k, v] = pair.split('=');
      api.setParam(k.trim(), isNaN(Number(v)) ? v.trim() : Number(v));
    }
  }
}

// Для ИИ-ассистента и отладки в консоли: studyscope.scene.describe()
window.studyscope = {
  get scene() { return state.scene?.api || null; },
  get lesson() { return state.lesson ? { course: state.course.id, lesson: state.lesson.id, title: state.lesson.title } : null; },
};

// =====================================================================
// События
// =====================================================================
function bindEvents() {
  addEventListener('hashchange', route);

  document.addEventListener('click', (e) => {
    const t = e.target;

    const termLink = t.closest('[data-term]');
    if (termLink) {
      e.preventDefault();
      if (termLink.dataset.direct || termLink.closest('.mentions')) { goTerm(termLink.dataset.term); return; }
      openPicker(termLink);
      return;
    }

    const sceneLink = t.closest('.scene-link');
    if (sceneLink) { e.preventDefault(); sceneAction(sceneLink.dataset.sceneAction, sceneLink.dataset.arg); return; }

    const actionEl = t.closest('[data-action]');
    const action = actionEl?.dataset.action;
    if (action) e.preventDefault();
    if (action === 'close-picker') closePicker();
    else if (action === 'term') goTerm(actionEl.dataset.slug);
    else if (action === 'external') goExternal(actionEl.dataset.slug, actionEl.dataset.src);
    else if (action === 'both') goTerm(actionEl.dataset.slug, actionEl.dataset.src);
    else if (action === 'view') openView(actionEl.dataset.view);
    else if (action === 'back') {
      state.readerStack.pop();
      const prev = state.readerStack.pop() || { view: 'lesson' };
      openView(prev.view, prev.arg);
    } else if (action === 'inline-wiki') showInlineWiki(actionEl);

    const view = t.closest('.reader-bar button')?.dataset.view;
    if (view) openView(view, null, { push: false });

    if (!els.picker.hidden && !t.closest('#link-picker')) closePicker();
    if (t === els.overlay) closeSearch();
    const item = t.closest('.search-item');
    if (item) chooseResult(searchItems[Number(item.dataset.i)]);
    if (document.body.classList.contains('nav-open') && !t.closest('#lesson-nav, #toggle-nav')) {
      document.body.classList.remove('nav-open');
    }
  });

  document.addEventListener('mouseover', (e) => {
    const link = e.target.closest('.wiki-link');
    if (link && !link.closest('#link-picker')) {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => showPopover(link), 400);
    }
    const sl = e.target.closest('.scene-link');
    if (sl && sl.dataset.sceneAction === 'highlight') sceneAction('highlight', sl.dataset.arg, { transient: true });
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('.wiki-link')) hidePopover();
    const sl = e.target.closest('.scene-link');
    if (sl && sl.dataset.sceneAction === 'highlight') state.scene?.api?.highlight(null);
  });

  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); els.overlay.hidden ? openSearch() : closeSearch(); return; }
    if (e.key === '/' && !typing && els.overlay.hidden) { e.preventDefault(); openSearch(); return; }
    if (e.key === 'Escape') { closeSearch(); closePicker(); hidePopover(); }
    if (els.overlay.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); searchSel = Math.min(searchSel + 1, searchItems.length - 1); markSel(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); searchSel = Math.max(searchSel - 1, 0); markSel(); }
    if (e.key === 'Enter') { e.preventDefault(); chooseResult(searchItems[searchSel]); }
  });

  let searchTimer = null;
  els.searchInput.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 80); });
  els.openSearch.addEventListener('click', openSearch);
  els.courseSelect.addEventListener('change', () => { location.hash = `#/${els.courseSelect.value}`; });
  els.toggleNav.addEventListener('click', () => document.body.classList.toggle('nav-open'));
  addEventListener('resize', () => { closePicker(); hidePopover(); });
  els.body.addEventListener('scroll', () => { if (performance.now() - pickerOpenedAt > 500) closePicker(); hidePopover(); }, { passive: true });
}

function goTerm(slug, withWikiSrc) {
  closePicker();
  if (!state.lesson) { location.hash = `#/term/${slug}`; return; }
  openView('term', slug).then(() => {
    if (withWikiSrc) showInlineWiki(els.body.querySelector(`[data-action="inline-wiki"][data-src="${withWikiSrc}"]`));
  });
}
function goExternal(slug, src) {
  closePicker();
  if (!state.lesson) {
    const s = data.externalSources(slug).find((x) => x.id === src);
    window.open(`https://${s.lang}.wikipedia.org/w/index.php?search=${encodeURIComponent(s.title)}`, '_blank', 'noopener');
    return;
  }
  openView('external', { slug, src });
}
async function showInlineWiki(btn) {
  if (!btn) return;
  const root = btn.closest('.ext-block');
  root.querySelectorAll('[data-action="inline-wiki"]').forEach((b) => b.classList.toggle('primary', b === btn));
  const box = root.querySelector('.inline-wiki');
  const s = data.externalSources(btn.dataset.slug).find((x) => x.id === btn.dataset.src);
  box.innerHTML = '<p class="ctl-hint">Загружаю…</p>';
  box.innerHTML = wikiCard(await data.wikipediaSummary(s.lang, s.title), s);
}

// =====================================================================
// Старт
// =====================================================================
async function init() {
  await data.init();
  els.courseSelect.innerHTML = data.courses().map((c) => `<option value="${c.id}">${c.title}</option>`).join('');
  bindEvents();
  await initAccount();
  onAccountChange((event) => {
    const page = location.hash.replace(/^#\/?/, '').split('/')[0];
    if ((page === 'me' || page === 'admin' || AUTH_PAGES.includes(page)) && event !== 'PROFILE_UPDATED' && event !== 'PASSWORD_RECOVERY') route();
  });
  route();
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  els.openSearch.querySelector('kbd').textContent = isMac ? '⌘K' : 'Ctrl K';
}

init().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend',
    `<p style="padding:16px;color:var(--missing)">Не удалось загрузить контент (${err.message}). ` +
    `Открой проект через локальный сервер: <code>python3 -m http.server</code>.</p>`);
});
