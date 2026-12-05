// Небольшой набор элементов управления для панели поверх визуализации.
// Каждая сцена получает объект ui и сама решает, какие ручки ей нужны.
export function createUI(root) {
  const add = (html) => {
    const div = document.createElement('div');
    div.className = 'ctl';
    div.innerHTML = html;
    root.appendChild(div);
    return div;
  };

  return {
    title(text) {
      const d = add('');
      d.className = 'ctl-title';
      d.textContent = text;
    },

    slider({ label, min, max, step = 1, value, format = (v) => v, onInput }) {
      const d = add(`<label><span>${label}</span><b></b></label>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${value}">`);
      const input = d.querySelector('input');
      const out = d.querySelector('b');
      const sync = () => { out.textContent = format(Number(input.value)); };
      input.addEventListener('input', () => { sync(); onInput?.(Number(input.value)); });
      sync();
      return { set(v) { input.value = v; sync(); }, get: () => Number(input.value) };
    },

    toggle({ label, value = false, onChange }) {
      const d = add(`<label class="ctl-toggle"><input type="checkbox" ${value ? 'checked' : ''}><span>${label}</span></label>`);
      d.querySelector('label').style.justifyContent = 'flex-start';
      const input = d.querySelector('input');
      input.addEventListener('change', () => onChange?.(input.checked));
      return { set(v) { input.checked = v; } };
    },

    select({ label, options, value, onChange }) {
      const d = add(`<label><span>${label}</span></label><select>${options
        .map((o) => `<option value="${o.value}" ${o.value === value ? 'selected' : ''}>${o.label}</option>`)
        .join('')}</select>`);
      const sel = d.querySelector('select');
      sel.addEventListener('change', () => onChange?.(sel.value));
      return { set(v) { sel.value = v; } };
    },

    button({ label, onClick }) {
      const d = add(`<button class="ctl-btn">${label}</button>`);
      d.querySelector('button').addEventListener('click', onClick);
    },

    readout(label) {
      const d = add(`<div class="readout"><span>${label}</span><b>—</b></div>`);
      const b = d.querySelector('b');
      return { set(text) { b.textContent = text; } };
    },

    hint(text) {
      const d = add('');
      d.className = 'ctl-hint';
      d.innerHTML = text;
    },
  };
}

// Цвета из CSS-переменных — чтобы 2D-сцены следовали светлой/тёмной теме.
export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Canvas, который сам подстраивается под размер контейнера и плотность пикселей.
export function createCanvas(container, onResize) {
  const canvas = document.createElement('canvas');
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const size = { w: 1, h: 1 };
  const ro = new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    size.w = Math.max(1, container.clientWidth);
    size.h = Math.max(1, container.clientHeight);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize?.(size);
  });
  ro.observe(container);
  return { canvas, ctx, size, dispose: () => ro.disconnect() };
}
