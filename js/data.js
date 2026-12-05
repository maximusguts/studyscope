// Слой доступа к данным. Сейчас контент берётся из статических файлов в content/,
// позже этот же интерфейс будет читать из Supabase (таблицы courses, lessons,
// glossary_terms, curriculum_topics — см. supabase/migrations/0001_init.sql).
// Остальной код приложения знает только про функции этого модуля.

const cache = new Map();

async function text(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => (r.ok ? r.text() : null)).catch(() => null));
  }
  return cache.get(url);
}
async function json(url) {
  const t = await text(url);
  if (t == null) throw new Error(`не удалось загрузить ${url}`);
  return JSON.parse(t);
}

export const WIKI_RE = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

const db = { courses: [], terms: {}, curriculum: { subjects: [], topics: [] } };

export async function init() {
  const [courses, terms, curriculum] = await Promise.all([
    json('content/courses.json'),
    json('content/wiki/index.json'),
    json('content/curriculum/ua.json').catch(() => ({ subjects: [], topics: [] })),
  ]);
  db.courses = courses.courses;
  db.terms = terms;
  db.curriculum = curriculum;
  return db;
}

export const courses = () => db.courses;
export const course = (id) => db.courses.find((c) => c.id === id);
export const terms = () => db.terms;
export const term = (slug) => db.terms[slug];
export const topic = (id) => db.curriculum.topics.find((t) => t.id === id);
export const subject = (id) => db.curriculum.subjects.find((s) => s.id === id);

export const lessonBody = (courseId, lessonId) => text(`content/lessons/${courseId}/${lessonId}.md`);
export const termBody = (slug) => (db.terms[slug] ? text(`content/wiki/${slug}.md`) : Promise.resolve(null));

// ---------- индекс для поиска и упоминаний ----------
// Строится один раз в фоне: тексты всех уроков и статей.
let indexPromise = null;
export function contentIndex() {
  indexPromise ||= (async () => {
    const docs = [];
    const jobs = [];
    for (const c of db.courses) for (const l of c.lessons) {
      jobs.push(lessonBody(c.id, l.id).then((md) => docs.push({
        kind: 'lesson', key: `${c.id}/${l.id}`, href: `#/${c.id}/${l.id}`,
        title: l.title, context: c.title, md: md || '',
      })));
    }
    for (const [slug, t] of Object.entries(db.terms)) {
      jobs.push(termBody(slug).then((md) => docs.push({
        kind: 'term', key: slug, slug, title: t.title, context: 'Глоссарий', md: md || '',
      })));
    }
    await Promise.all(jobs);
    for (const t of db.curriculum.topics) {
      const s = subject(t.subject);
      const lessons = db.courses.flatMap((c) => c.lessons.filter((l) => l.topics?.includes(t.id)).map((l) => ({ c, l })));
      docs.push({
        kind: 'topic', key: t.id, title: t.title,
        context: `${s?.title || t.subject}, ${t.grade} клас`,
        href: lessons[0] ? `#/${lessons[0].c.id}/${lessons[0].l.id}` : null,
        md: `${s?.title || ''} ${t.grade} клас`, lessonsCount: lessons.length,
      });
    }
    for (const d of docs) d.plain = plainText(d.md);
    return docs;
  })();
  return indexPromise;
}

// Markdown → простой текст (для поиска и сниппетов).
export function plainText(md) {
  return md
    .replace(/\[\[(?:scene:[^|\]]+|[a-z0-9-]+)\|([^\]]+)\]\]/g, '$1')
    .replace(WIKI_RE, (_, s) => db.terms[s]?.title || s)
    .replace(/^#+\s*/gm, '')
    .replace(/[*_`>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Где упоминается статья: уроки и статьи со ссылкой [[slug]] + фраза вокруг ссылки.
export async function mentionsOf(slug) {
  const docs = await contentIndex();
  const out = [];
  for (const d of docs) {
    if (d.kind === 'topic' || d.key === slug) continue;
    const re = new RegExp(`\\[\\[${slug}(?:\\|([^\\]]+))?\\]\\]`);
    const m = d.md.match(re);
    if (!m) continue;
    // предложение, в котором стоит ссылка
    const before = d.md.slice(0, m.index);
    const start = Math.max(before.lastIndexOf('. '), before.lastIndexOf('\n')) + 1;
    const afterIdx = d.md.slice(m.index).search(/[.!?](\s|$)|\n/);
    const sentence = d.md.slice(start, afterIdx < 0 ? undefined : m.index + afterIdx + 1);
    out.push({ ...d, snippet: plainText(sentence).slice(0, 220) });
  }
  return out;
}

// Простой полнотекстовый поиск: регистр и ё не важны, слова ищутся по началу.
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е');
export async function search(query, limit = 24) {
  const q = norm(query.trim());
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const docs = await contentIndex();
  const results = [];
  for (const d of docs) {
    const title = norm(d.title), body = norm(d.plain);
    let score = 0;
    for (const w of words) {
      if (title.startsWith(w)) score += 6;
      else if (title.includes(w)) score += 4;
      if (body.includes(w)) score += 1 + Math.min(3, body.split(w).length - 2) * 0.3;
      else if (!title.includes(w)) { score = 0; break; }
    }
    if (!score) continue;
    if (d.kind === 'lesson') score += 0.5;
    if (d.kind === 'topic' && d.lessonsCount) score += 1;
    const i = body.indexOf(words[0]);
    const snippet = i < 0 ? d.plain.slice(0, 140)
      : (i > 50 ? '…' : '') + d.plain.slice(Math.max(0, i - 50), i + 110) + '…';
    results.push({ ...d, score, snippet });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

// ---------- внешние источники ----------
export function externalSources(slug) {
  const t = db.terms[slug];
  const wp = t?.sources?.wikipedia || {};
  const title = t?.title || slug;
  return [
    { id: 'wiki-uk', label: 'Вікіпедія (укр)', lang: 'uk', title: wp.uk || title },
    { id: 'wiki-ru', label: 'Википедия (рус)', lang: 'ru', title: wp.ru || title },
  ];
}

// Краткое содержание статьи Википедии через её открытый REST API (CORS разрешён).
export async function wikipediaSummary(lang, title) {
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}?redirect=true`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    return { title: j.title, extract: j.extract, url: j.content_urls?.desktop?.page, thumb: j.thumbnail?.source };
  } catch {
    return { title, extract: null, url: `https://${lang}.wikipedia.org/w/index.php?search=${encodeURIComponent(title)}` };
  }
}
