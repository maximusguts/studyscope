// StudyScope — точка входа: маршрутизация, курсы, уроки, вики.
import { marked } from 'marked';
import { loadScene } from './scenes/index.js';
import { createUI } from './ui.js';

const $ = (sel) => document.querySelector(sel);
const els = {
  home: $('#home'), courseList: $('#course-list'), workspace: $('#workspace'),
  nav: $('#lesson-nav'), viewport: $('#viewport'), controls: $('#controls'), sceneError: $('#scene-error'),
  lessonPane: $('#lesson-pane'), wikiPane: $('#wiki-pane'), courseSelect: $('#course-select'),
  toggleNav: $('#toggle-nav'), openGlossary: $('#open-glossary'), popover: $('#popover'),
};

const state = {
  courses: [], wiki: {}, course: null, lesson: null,
  scene: null, sceneToken: 0,
  wikiStack: [],          // история открытых статей (как «назад» в вики)
  textCache: new Map(),
  backlinks: null,        // slug -> [{course, lesson}]
};

// ---------- загрузка ----------
async function fetchText(url) {
  if (state.textCache.has(url)) return state.textCache.get(url);
  const res = await fetch(url);
  const text = res.ok ? await res.text() : null;
  state.textCache.set(url, text);
  return text;
}
const lessonUrl = (courseId, lessonId) => `content/lessons/${courseId}/${lessonId}.md`;
const wikiUrl = (slug) => `content/wiki/${slug}.md`;

// ---------- markdown с вики-ссылками ----------
// [[slug]] или [[slug|текст ссылки]] -> ссылка на статью content/wiki/slug.md
const WIKI_RE = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;
function renderMarkdown(md) {
  const withLinks = md.replace(WIKI_RE, (_, slug, label) => {
    const entry = state.wiki[slug];
    const text = label || entry?.title || slug;
    const cls = entry ? 'wiki-link' : 'wiki-link missing';
    const title = entry ? '' : ' title="Статья ещё не написана"';
    return `<a href="#" class="${cls}" data-wiki="${slug}"${title}>${text}</a>`;
  });
  return marked.parse(withLinks);
}

// ---------- маршруты: #/  |  #/курс  |  #/курс/урок ----------
function parseHash() {
  const [, courseId, lessonId] = location.hash.replace(/^#/, '').split('/');
  return { courseId: courseId || null, lessonId: lessonId || null };
}

async function route() {
  const { courseId, lessonId } = parseHash();
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return showHome();
  const lesson = course.lessons.find((l) => l.id === lessonId) || course.lessons[0];
  if (!lessonId || lesson.id !== lessonId) {
    history.replaceState(null, '', `#/${course.id}/${lesson.id}`);
  }
  await showLesson(course, lesson);
}

// ---------- главная ----------
function showHome() {
  disposeScene();
  state.course = state.lesson = null;
  document.body.classList.remove('nav-open');
  els.workspace.hidden = true;
  els.home.hidden = false;
  els.courseSelect.hidden = els.toggleNav.hidden = els.openGlossary.hidden = true;
  document.title = 'StudyScope';
  els.courseList.innerHTML = state.courses.map((c) => `
    <a class="course-card" href="#/${c.id}" style="--card-color:${c.color || 'var(--accent)'}">
      <div class="course-meta"><span class="chip">${c.subject}</span><span>${c.level || ''}</span></div>
      <h2>${c.title}</h2>
      <p>${c.description}</p>
      <div class="course-meta"><span>${c.lessons.length} ${plural(c.lessons.length, 'урок', 'урока', 'уроков')}</span></div>
    </a>`).join('');
}

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// ---------- урок ----------
async function showLesson(course, lesson) {
  els.home.hidden = true;
  els.workspace.hidden = false;
  els.courseSelect.hidden = els.toggleNav.hidden = els.openGlossary.hidden = false;
  document.body.classList.remove('nav-open');

  const courseChanged = state.course !== course;
  state.course = course;
  state.lesson = lesson;
  document.title = `${lesson.title} — StudyScope`;
  els.courseSelect.value = course.id;
  if (courseChanged) renderNav();
  els.nav.querySelectorAll('.lesson-link').forEach((a) => a.classList.toggle('active', a.dataset.id === lesson.id));

  switchTab('lesson');
  els.lessonPane.innerHTML = '<p class="ctl-hint">Загрузка…</p>';
  mountScene(lesson);

  const md = await fetchText(lessonUrl(course.id, lesson.id));
  if (state.lesson !== lesson) return;
  els.lessonPane.innerHTML = md ? renderMarkdown(md) + lessonFooter(course, lesson)
    : `<h1>${lesson.title}</h1><p class="ctl-hint">Текст урока не найден: <code>${lessonUrl(course.id, lesson.id)}</code></p>`;
  els.lessonPane.scrollTop = 0;
}

function lessonFooter(course, lesson) {
  const i = course.lessons.indexOf(lesson);
  const prev = course.lessons[i - 1], next = course.lessons[i + 1];
  return `<p style="display:flex;justify-content:space-between;margin-top:32px">
    <span>${prev ? `<a href="#/${course.id}/${prev.id}">← ${prev.title}</a>` : ''}</span>
    <span>${next ? `<a href="#/${course.id}/${next.id}">${next.title} →</a>` : ''}</span></p>`;
}

function renderNav() {
  const c = state.course;
  els.nav.innerHTML = `<h3>${c.title}</h3>` + c.lessons.map((l, i) => `
    <a class="lesson-link" data-id="${l.id}" href="#/${c.id}/${l.id}">
      <span class="lesson-num">${i + 1}</span><span>${l.title}</span>
    </a>`).join('');
}

// ---------- визуализация ----------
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
    state.scene = mod.mount(els.viewport, lesson.params || {}, ui, { openWiki });
    // панель параметров сворачивается, чтобы не закрывать модель на узком экране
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

// ---------- вики ----------
function switchTab(tab) {
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  els.lessonPane.hidden = tab !== 'lesson';
  els.wikiPane.hidden = tab !== 'wiki';
  if (tab === 'wiki' && !state.wikiStack.length) renderGlossary();
}

export async function openWiki(slug, { push = true } = {}) {
  if (push) {
    if (state.wikiStack.at(-1) !== slug) state.wikiStack.push(slug);
  }
  switchTab('wiki');
  const entry = state.wiki[slug];
  const md = entry ? await fetchText(wikiUrl(slug)) : null;
  const crumbs = state.wikiStack.slice(-4).map((s) => state.wiki[s]?.title || s).join(' › ');
  const body = md ? renderMarkdown(md)
    : `<h1>${slug}</h1><p>Статья ещё не написана. Создай файл <code>${wikiUrl(slug)}</code> и добавь запись в <code>content/wiki/index.json</code>.</p>`;
  els.wikiPane.innerHTML = `
    <div class="wiki-head">
      <button class="icon-btn" data-action="wiki-back" aria-label="Назад">←</button>
      <button class="text-btn" data-action="glossary">Все статьи</button>
      <span class="crumbs">${crumbs}</span>
    </div>
    <div class="prose">${body}</div>
    <div class="backlinks" id="backlinks"></div>`;
  els.wikiPane.scrollTop = 0;
  renderBacklinks(slug);
}

function renderGlossary(filter = '') {
  state.wikiStack = [];
  const q = filter.trim().toLowerCase();
  const items = Object.entries(state.wiki)
    .filter(([, e]) => !q || e.title.toLowerCase().includes(q))
    .sort((a, b) => a[1].title.localeCompare(b[1].title, 'ru'));
  const listHtml = items.map(([slug, e]) => `<li><a href="#" class="wiki-link" data-wiki="${slug}">${e.title}</a></li>`).join('');
  if (!els.wikiPane.querySelector('.wiki-search')) {
    els.wikiPane.innerHTML = `<div class="prose"><h1>Глоссарий</h1></div>
      <input class="wiki-search" type="search" placeholder="Поиск по статьям…" aria-label="Поиск по статьям">
      <ul class="glossary-list"></ul>`;
    els.wikiPane.querySelector('.wiki-search').addEventListener('input', (e) => renderGlossary(e.target.value));
  }
  els.wikiPane.querySelector('.glossary-list').innerHTML = listHtml || '<li class="ctl-hint">Ничего не найдено</li>';
}

// «Где встречается»: какие уроки и статьи ссылаются на эту статью.
async function buildBacklinks() {
  if (state.backlinks) return state.backlinks;
  const map = {};
  const add = (slug, item) => ((map[slug] ||= []).some((x) => x.href === item.href) || map[slug].push(item));
  const jobs = [];
  for (const c of state.courses) for (const l of c.lessons) {
    jobs.push(fetchText(lessonUrl(c.id, l.id)).then((md) => {
      for (const m of (md || '').matchAll(WIKI_RE)) add(m[1], { title: `${l.title}`, href: `#/${c.id}/${l.id}`, kind: 'lesson' });
    }));
  }
  for (const slug of Object.keys(state.wiki)) {
    jobs.push(fetchText(wikiUrl(slug)).then((md) => {
      for (const m of (md || '').matchAll(WIKI_RE)) if (m[1] !== slug) add(m[1], { title: state.wiki[slug].title, wiki: slug, href: '#', kind: 'wiki' });
    }));
  }
  await Promise.all(jobs);
  return (state.backlinks = map);
}

async function renderBacklinks(slug) {
  const map = await buildBacklinks();
  const box = els.wikiPane.querySelector('#backlinks');
  if (!box || state.wikiStack.at(-1) !== slug) return;
  const items = map[slug] || [];
  if (!items.length) return;
  const lessons = items.filter((i) => i.kind === 'lesson');
  const articles = items.filter((i) => i.kind === 'wiki');
  box.innerHTML = `<h4>Где встречается</h4>
    ${lessons.length ? `<p>Уроки: ${lessons.map((i) => `<a href="${i.href}">${i.title}</a>`).join(', ')}</p>` : ''}
    ${articles.length ? `<p>Статьи: ${articles.map((i) => `<a href="#" class="wiki-link" data-wiki="${i.wiki}">${i.title}</a>`).join(', ')}</p>` : ''}`;
}

// Превью статьи при наведении (как в Википедии).
let hoverTimer = null;
async function showPopover(link) {
  const slug = link.dataset.wiki;
  const entry = state.wiki[slug];
  if (!entry) return;
  const md = await fetchText(wikiUrl(slug));
  if (!md || !link.matches(':hover')) return;
  const firstPara = md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith('#')) || '';
  const tmp = document.createElement('div');
  tmp.innerHTML = marked.parseInline(firstPara.replace(WIKI_RE, (_, s, label) => label || state.wiki[s]?.title || s));
  els.popover.innerHTML = `<b>${entry.title}</b><p>${tmp.textContent.slice(0, 260)}${tmp.textContent.length > 260 ? '…' : ''}</p>`;
  els.popover.hidden = false;
  const r = link.getBoundingClientRect();
  const pw = els.popover.offsetWidth, ph = els.popover.offsetHeight;
  let left = Math.min(Math.max(8, r.left), innerWidth - pw - 8);
  let top = r.bottom + 8;
  if (top + ph > innerHeight - 8) top = r.top - ph - 8;
  els.popover.style.left = `${left}px`;
  els.popover.style.top = `${top}px`;
}
function hidePopover() { clearTimeout(hoverTimer); els.popover.hidden = true; }

// ---------- события ----------
function bindEvents() {
  addEventListener('hashchange', route);

  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-wiki]');
    if (link) { e.preventDefault(); hidePopover(); openWiki(link.dataset.wiki); return; }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'wiki-back') {
      state.wikiStack.pop();
      const prev = state.wikiStack.at(-1);
      if (prev) openWiki(prev, { push: false }); else { els.wikiPane.innerHTML = ''; renderGlossary(); }
    } else if (action === 'glossary') {
      els.wikiPane.innerHTML = ''; renderGlossary();
    }
    const tab = e.target.closest('.tabs button')?.dataset.tab;
    if (tab) switchTab(tab);
    if (document.body.classList.contains('nav-open') && !e.target.closest('#lesson-nav, #toggle-nav')) {
      document.body.classList.remove('nav-open');
    }
  });

  document.addEventListener('mouseover', (e) => {
    const link = e.target.closest('.wiki-link');
    if (!link) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => showPopover(link), 350);
  });
  document.addEventListener('mouseout', (e) => { if (e.target.closest('.wiki-link')) hidePopover(); });

  els.courseSelect.addEventListener('change', () => { location.hash = `#/${els.courseSelect.value}`; });
  els.toggleNav.addEventListener('click', () => document.body.classList.toggle('nav-open'));
  els.openGlossary.addEventListener('click', () => { els.wikiPane.innerHTML = ''; switchTab('wiki'); renderGlossary(); });
}

// ---------- старт ----------
async function init() {
  const [courses, wiki] = await Promise.all([
    fetch('content/courses.json').then((r) => r.json()),
    fetch('content/wiki/index.json').then((r) => r.json()),
  ]);
  state.courses = courses.courses;
  state.wiki = wiki;
  els.courseSelect.innerHTML = state.courses.map((c) => `<option value="${c.id}">${c.title}</option>`).join('');
  bindEvents();
  route();
}

init().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend',
    `<p style="padding:16px;color:var(--missing)">Не удалось загрузить контент (${err.message}). ` +
    `Открой проект через локальный сервер: <code>python3 -m http.server</code>.</p>`);
});
