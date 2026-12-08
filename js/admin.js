// Отладочный просмотр и редактирование базы (#/admin/db). Только для роли admin.
// Работает от имени вошедшего админа через обычный API — права проверяет база (RLS),
// секретный ключ не нужен. Изменения пишутся сразу.
import { supabase } from './supabase.js';
import * as auth from './auth.js';

const PAGE = 50;
const USERS = '__users';   // псевдотаблица: auth.users через функцию admin_users()
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const st = {
  root: null, schema: null, counts: {},
  table: null, page: 0, order: null, desc: false, filterCol: '', filterVal: '',
  rows: [], total: 0, edit: null,   // edit: {row|null (новая), index}
};

// ---------- схема ----------
async function loadSchema() {
  const { data, error } = await supabase.rpc('admin_columns');
  if (error) throw error;
  const schema = {};
  for (const c of data) (schema[c.table_name] ||= []).push(c);
  return schema;
}
const cols = (t) => (st.schema[t] || []);
const pkCols = (t) => cols(t).filter((c) => c.pk_position).sort((a, b) => a.pk_position - b.pk_position);
const visibleCols = (t) => cols(t).filter((c) => !c.is_generated);
const isJson = (c) => /json|ARRAY/.test(c.data_type);
const isNum = (c) => /int|real|numeric|double/.test(c.data_type);
const isBool = (c) => c.data_type === 'boolean';

// ---------- вход ----------
export async function renderAdminPage(container) {
  st.root = container;
  const p = auth.currentProfile();
  if (!auth.user()) {
    container.innerHTML = `<div class="term-page pane"><h1>База данных</h1><p>Нужно <a href="#/login">войти</a> под администратором.</p></div>`;
    return;
  }
  if (p?.role !== 'admin') {
    container.innerHTML = `<div class="term-page pane"><h1>База данных</h1>
      <p>Страница только для администратора. Твоя роль: <b>${esc(p?.role || 'student')}</b>.</p>
      <p class="ctl-hint">Назначить роль можно в Supabase → SQL Editor:<br>
      <code>update public.profiles set role = 'admin' where id = '${esc(auth.user().id)}';</code></p></div>`;
    return;
  }
  container.innerHTML = `<div class="admin-page"><p class="ctl-hint">Загружаю схему…</p></div>`;
  try {
    st.schema = await loadSchema();
  } catch (e) {
    container.innerHTML = `<div class="term-page pane"><h1>База данных</h1>
      <p class="auth-msg error">Не удалось прочитать схему: ${esc(e.message)}</p>
      <p class="ctl-hint">Скорее всего, не применена миграция <code>supabase/migrations/0004_admin_debug.sql</code>.</p></div>`;
    return;
  }
  st.table ||= 'profiles';
  container.innerHTML = `<div class="admin-page">
    <aside class="admin-tables"><h2 class="section-label">Таблицы</h2><div class="admin-table-list"></div></aside>
    <section class="admin-main"></section>
    <aside class="admin-editor" hidden></aside>
  </div>`;
  container.querySelector('.admin-page').addEventListener('click', onClick);
  container.querySelector('.admin-page').addEventListener('submit', onSubmit);
  container.querySelector('.admin-page').addEventListener('change', onChange);
  renderTableList();
  loadCounts();
  await openTable(st.table);
}

function renderTableList() {
  const names = [USERS, ...Object.keys(st.schema).sort()];
  st.root.querySelector('.admin-table-list').innerHTML = names.map((t) => `
    <button class="admin-tbl ${t === st.table ? 'active' : ''}" data-table="${t}">
      <span>${t === USERS ? 'auth.users' : t}</span><span class="ctl-hint">${st.counts[t] ?? ''}</span></button>`).join('');
}

async function loadCounts() {
  await Promise.all(Object.keys(st.schema).map(async (t) => {
    const { count } = await supabase.from(t).select('*', { count: 'exact', head: true });
    st.counts[t] = count ?? '?';
  }));
  const { data } = await supabase.rpc('admin_users');
  st.counts[USERS] = data?.length ?? '?';
  renderTableList();
}

// ---------- таблица ----------
async function openTable(t) {
  if (st.table !== t) Object.assign(st, { page: 0, order: null, desc: false, filterCol: '', filterVal: '' });
  st.table = t;
  st.edit = null;
  renderTableList();
  renderEditor();
  await loadRows();
}

async function loadRows() {
  const main = st.root.querySelector('.admin-main');
  main.innerHTML = '<p class="ctl-hint">Загружаю…</p>';
  try {
    if (st.table === USERS) {
      const { data, error } = await supabase.rpc('admin_users');
      if (error) throw error;
      st.rows = data; st.total = data.length;
    } else {
      const sel = visibleCols(st.table).map((c) => c.column_name).join(',');
      let q = supabase.from(st.table).select(sel, { count: 'exact' });
      if (st.filterCol && st.filterVal !== '') {
        const c = cols(st.table).find((x) => x.column_name === st.filterCol);
        if (st.filterVal === 'null') q = q.is(st.filterCol, null);
        else if (c && /text|char/.test(c.data_type)) q = q.ilike(st.filterCol, `%${st.filterVal}%`);
        else q = q.eq(st.filterCol, st.filterVal);
      }
      const order = st.order || pkCols(st.table)[0]?.column_name;
      if (order) q = q.order(order, { ascending: !st.desc });
      q = q.range(st.page * PAGE, st.page * PAGE + PAGE - 1);
      const { data, error, count } = await q;
      if (error) throw error;
      st.rows = data; st.total = count ?? data.length;
    }
  } catch (e) {
    main.innerHTML = `<p class="auth-msg error">${esc(e.message)}</p>`;
    return;
  }
  renderMain();
}

function cell(v) {
  if (v === null || v === undefined) return '<span class="admin-null">null</span>';
  if (typeof v === 'object') v = JSON.stringify(v);
  v = String(v);
  return esc(v.length > 70 ? v.slice(0, 70) + '…' : v);
}

function renderMain() {
  const main = st.root.querySelector('.admin-main');
  const users = st.table === USERS;
  const columns = users ? Object.keys(st.rows[0] || { id: 1, email: 1 }) : visibleCols(st.table).map((c) => c.column_name);
  const pages = Math.max(1, Math.ceil(st.total / PAGE));
  main.innerHTML = `
    <div class="admin-toolbar">
      <h1>${users ? 'auth.users' : esc(st.table)}</h1>
      <span class="ctl-hint">${st.total} ${users ? 'польз.' : 'строк'}</span>
      <div class="spacer"></div>
      ${users ? '' : `<form class="admin-filter" data-form="filter">
        <select name="col"><option value="">фильтр…</option>${columns.map((c) => `<option ${c === st.filterCol ? 'selected' : ''}>${c}</option>`).join('')}</select>
        <input name="val" placeholder="значение (null — пусто)" value="${esc(st.filterVal)}">
        <button class="ctl-btn">Найти</button></form>
        <button class="ctl-btn primary" data-admin="new">+ Строка</button>`}
      <button class="ctl-btn" data-admin="reload" title="Обновить">↻</button>
    </div>
    ${users ? '<p class="ctl-hint">Только просмотр. Роль меняется в таблице profiles.</p>' : ''}
    <div class="admin-grid-wrap"><table class="admin-grid">
      <thead><tr>${columns.map((c) => `<th data-sort="${users ? '' : c}">${c}${st.order === c ? (st.desc ? ' ↓' : ' ↑') : ''}</th>`).join('')}</tr></thead>
      <tbody>${st.rows.map((r, i) => `<tr data-row="${i}" class="${st.edit?.index === i ? 'sel' : ''}">${columns.map((c) => `<td>${cell(r[c])}</td>`).join('')}</tr>`).join('')
        || `<tr><td colspan="${columns.length}" class="ctl-hint">Пусто</td></tr>`}</tbody>
    </table></div>
    ${users ? '' : `<div class="admin-pager">
      <button class="ctl-btn" data-admin="prev" ${st.page ? '' : 'disabled'}>←</button>
      <span class="ctl-hint">стр. ${st.page + 1} из ${pages}</span>
      <button class="ctl-btn" data-admin="next" ${st.page + 1 < pages ? '' : 'disabled'}>→</button></div>`}`;
}

// ---------- редактор строки ----------
function fieldValue(c, v) {
  if (v === null || v === undefined) return '';
  if (isJson(c)) return JSON.stringify(v, null, 2);
  return String(v);
}

function renderEditor() {
  const box = st.root.querySelector('.admin-editor');
  if (!st.edit || st.table === USERS) { box.hidden = true; return; }
  const row = st.edit.row;
  const isNew = !row;
  box.hidden = false;
  box.innerHTML = `<form data-form="row">
    <div class="admin-editor-head"><h2>${isNew ? 'Новая строка' : 'Строка'}</h2>
      <button type="button" class="auth-close" data-admin="close" aria-label="Закрыть">×</button></div>
    ${visibleCols(st.table).map((c) => {
      const v = row ? row[c.column_name] : undefined;
      const locked = c.is_identity || (!isNew && c.pk_position);
      const nul = v === null || (isNew && !c.has_default && c.is_nullable);
      const name = `f_${c.column_name}`;
      let input;
      if (isBool(c)) {
        input = `<select name="${name}" ${locked ? 'disabled' : ''}>
          ${isNew && c.has_default ? '<option value="" selected>по умолчанию</option>' : ''}
          <option value="true" ${v === true ? 'selected' : ''}>true</option>
          <option value="false" ${v === false ? 'selected' : ''}>false</option></select>`;
      } else if (isJson(c) || /text/.test(c.data_type) && String(v ?? '').length > 60) {
        input = `<textarea name="${name}" rows="${isJson(c) ? 4 : 8}" ${locked ? 'readonly' : ''}>${esc(fieldValue(c, v))}</textarea>`;
      } else {
        input = `<input name="${name}" value="${esc(fieldValue(c, v))}" ${locked ? 'readonly' : ''}
          placeholder="${isNew && (c.has_default || c.is_identity) ? 'по умолчанию' : ''}">`;
      }
      return `<label class="admin-field ${locked ? 'locked' : ''}">
        <span>${c.column_name} <small>${c.data_type}${c.pk_position ? ' · PK' : ''}</small>
        ${c.is_nullable && !locked ? `<label class="admin-null-toggle"><input type="checkbox" name="n_${c.column_name}" ${nul ? 'checked' : ''}> null</label>` : ''}</span>
        ${input}</label>`;
    }).join('')}
    <p class="auth-msg" hidden></p>
    <div class="admin-editor-actions">
      <button class="ctl-btn primary">${isNew ? 'Добавить' : 'Сохранить'}</button>
      ${isNew ? '' : '<button type="button" class="ctl-btn admin-danger" data-admin="delete">Удалить</button>'}
    </div>
    <p class="ctl-hint">Изменения пишутся в базу сразу. Чтобы сайт показал новый контент, обнови страницу.</p>
  </form>`;
}

function parse(c, raw) {
  if (isBool(c)) return raw === '' ? '' : raw === 'true';
  if (isNum(c)) { if (raw.trim() === '') return null; const n = Number(raw); if (Number.isNaN(n)) throw new Error(`${c.column_name}: нужно число`); return n; }
  if (isJson(c)) { if (raw.trim() === '') return null; try { return JSON.parse(raw); } catch { throw new Error(`${c.column_name}: неверный JSON`); } }
  return raw;
}

function pkMatch(row) {
  return Object.fromEntries(pkCols(st.table).map((c) => [c.column_name, row[c.column_name]]));
}

async function onSubmit(e) {
  e.preventDefault();
  const form = e.target;
  if (form.dataset.form === 'filter') {
    st.filterCol = form.col.value; st.filterVal = form.val.value.trim(); st.page = 0;
    return loadRows();
  }
  if (form.dataset.form !== 'row') return;
  const msg = form.querySelector('.auth-msg');
  const show = (t, k = 'error') => { msg.textContent = t; msg.className = `auth-msg ${k}`; msg.hidden = false; };
  const row = st.edit.row;
  const isNew = !row;
  const payload = {};
  try {
    for (const c of visibleCols(st.table)) {
      if (c.is_identity || (!isNew && c.pk_position)) continue;
      const el = form.elements[`f_${c.column_name}`];
      const nullBox = form.elements[`n_${c.column_name}`];
      let v = nullBox?.checked ? null : parse(c, el.value);
      if (isNew && v === '' && c.has_default) continue;        // пусто → значение по умолчанию
      if (isNew && v === null && c.has_default && !nullBox?.checked) continue;
      if (!isNew && JSON.stringify(v) === JSON.stringify(row[c.column_name] ?? null)) continue; // не менялось
      payload[c.column_name] = v;
    }
  } catch (err) { return show(err.message); }
  if (!isNew && !Object.keys(payload).length) return show('Ничего не изменилось.', 'ok');
  const q = isNew ? supabase.from(st.table).insert(payload).select()
    : supabase.from(st.table).update(payload).match(pkMatch(row)).select();
  const { data, error } = await q;
  if (error) return show(`${error.message}${error.hint ? ` — ${error.hint}` : ''}`);
  if (!data?.length) return show('База не вернула строку — вероятно, правило доступа (RLS) не пустило.');
  await loadRows();
  const i = st.rows.findIndex((r) => JSON.stringify(pkMatch(r)) === JSON.stringify(pkMatch(data[0])));
  st.edit = i >= 0 ? { row: st.rows[i], index: i } : null;
  renderMain(); renderEditor();
  const m = st.root.querySelector('.admin-editor .auth-msg');
  if (m) { m.textContent = isNew ? 'Добавлено ✓' : 'Сохранено ✓'; m.className = 'auth-msg ok'; m.hidden = false; }
  st.counts[st.table] = st.total; renderTableList();
}

function onChange(e) {
  // ввод значения снимает галочку null
  const f = e.target.closest('.admin-field');
  if (f && e.target.name?.startsWith('f_')) { const n = f.querySelector('[name^="n_"]'); if (n) n.checked = false; }
}

async function onClick(e) {
  const t = e.target;
  const tbl = t.closest('[data-table]');
  if (tbl) return openTable(tbl.dataset.table);
  const th = t.closest('th[data-sort]');
  if (th && th.dataset.sort) {
    if (st.order === th.dataset.sort) st.desc = !st.desc; else { st.order = th.dataset.sort; st.desc = false; }
    return loadRows();
  }
  const tr = t.closest('tr[data-row]');
  if (tr) { const i = Number(tr.dataset.row); st.edit = { row: st.rows[i], index: i }; renderMain(); return renderEditor(); }
  const a = t.closest('[data-admin]')?.dataset.admin;
  if (!a) return;
  if (a === 'new') { st.edit = { row: null, index: -1 }; renderMain(); renderEditor(); }
  else if (a === 'close') { st.edit = null; renderMain(); renderEditor(); }
  else if (a === 'reload') { loadRows(); loadCounts(); }
  else if (a === 'prev') { st.page--; loadRows(); }
  else if (a === 'next') { st.page++; loadRows(); }
  else if (a === 'delete') {
    const key = pkMatch(st.edit.row);
    if (!confirm(`Удалить строку из ${st.table}?\n${JSON.stringify(key)}\n\nЭто нельзя отменить.`)) return;
    const { data, error } = await supabase.from(st.table).delete().match(key).select();
    const m = st.root.querySelector('.admin-editor .auth-msg');
    if (error || !data?.length) {
      m.textContent = error ? error.message : 'Не удалилось — вероятно, не пустило правило доступа (RLS).';
      m.className = 'auth-msg error'; m.hidden = false; return;
    }
    st.edit = null; renderEditor(); await loadRows(); st.counts[st.table] = st.total; renderTableList();
  }
}
