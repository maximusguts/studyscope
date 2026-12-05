// Ферма Уоррена (2D): усилия в стержнях считаются методом перемещений
// (матрица жёсткости шарнирно-стержневой системы). Красный — растяжение, синий — сжатие.
import { createCanvas, cssVar } from '../ui.js';
import { arrow } from './pendulum.js';

function buildTruss(panels, w = 2, h = 2) {
  const nodes = [];
  for (let i = 0; i <= panels; i++) nodes.push([i * w, 0]);           // нижний пояс: 0..N
  for (let i = 0; i < panels; i++) nodes.push([(i + 0.5) * w, h]);    // верхний пояс: N+1..2N
  const top = (i) => panels + 1 + i;
  const members = [];
  for (let i = 0; i < panels; i++) members.push({ a: i, b: i + 1, kind: 'нижний пояс' });
  for (let i = 0; i < panels - 1; i++) members.push({ a: top(i), b: top(i + 1), kind: 'верхний пояс' });
  for (let i = 0; i < panels; i++) {
    members.push({ a: i, b: top(i), kind: 'раскос' });
    members.push({ a: top(i), b: i + 1, kind: 'раскос' });
  }
  // опоры: слева шарнир (x и y закреплены), справа каток (только y)
  const fixed = [0, 1, 2 * panels + 1];
  return { nodes, members, fixed, panels, span: panels * w, h };
}

// Решение K·u = F. EA = 1: для статически определимой фермы усилия от EA не зависят.
function solve(truss, loads) {
  const { nodes, members, fixed } = truss;
  const n = nodes.length * 2;
  const K = Array.from({ length: n }, () => new Float64Array(n));
  const F = new Float64Array(n);
  for (const m of members) {
    const [x1, y1] = nodes[m.a], [x2, y2] = nodes[m.b];
    m.L = Math.hypot(x2 - x1, y2 - y1);
    m.c = (x2 - x1) / m.L; m.s = (y2 - y1) / m.L;
    const idx = [2 * m.a, 2 * m.a + 1, 2 * m.b, 2 * m.b + 1];
    const v = [-m.c, -m.s, m.c, m.s];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[idx[i]][idx[j]] += (v[i] * v[j]) / m.L;
  }
  for (const [node, P] of loads) F[2 * node + 1] -= P;

  const free = [...Array(n).keys()].filter((d) => !fixed.includes(d));
  const A = free.map((i) => [...free.map((j) => K[i][j]), F[i]]);
  // Гаусс с выбором главного элемента
  const m = free.length;
  for (let col = 0; col < m; col++) {
    let piv = col;
    for (let r = col + 1; r < m; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]];
    for (let r = 0; r < m; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let k = col; k <= m; k++) A[r][k] -= f * A[col][k];
    }
  }
  const u = new Float64Array(n);
  free.forEach((d, i) => { u[d] = A[i][m] / A[i][i]; });

  const forces = members.map((mb) =>
    ((u[2 * mb.b] - u[2 * mb.a]) * mb.c + (u[2 * mb.b + 1] - u[2 * mb.a + 1]) * mb.s) / mb.L);
  // реакции опор = K·u − F в закреплённых степенях свободы
  const reactions = fixed.map((d) => K[d].reduce((s, k, j) => s + k * u[j], 0) - F[d]);
  return { u, forces, reactions };
}

export function mount(el, params, ui) {
  const { ctx: c, size, canvas, dispose: disposeCanvas } = createCanvas(el, () => draw());

  let panels = params.panels ?? 6;
  let truss = buildTruss(panels);
  let loadNode = Math.floor(panels / 2);
  let P = 100;        // кН
  let mode = 'point';
  let showValues = true;
  let showDeformed = false;
  let result;
  let hl = null, hlTimer = 0, anim = 0; // подсветка: kind стержней, 'max-tension', 'max-compression', 'supports', 'load'

  ui.title('Ферма моста');
  const panelSlider = ui.slider({
    label: 'Число панелей', min: 3, max: 10, step: 1, value: panels, format: (v) => v,
    onInput: (v) => { panels = v; truss = buildTruss(panels); loadNode = Math.min(loadNode, panels - 1); posSlider.set(loadNode); recompute(); },
  });
  const modeCtl = ui.select({
    label: 'Нагрузка', value: 'point',
    options: [{ value: 'point', label: 'Сосредоточенная (грузовик)' }, { value: 'uniform', label: 'Равномерная (по всем узлам)' }],
    onChange: (v) => { mode = v; recompute(); },
  });
  const pCtl = ui.slider({ label: 'Величина P', min: 10, max: 300, step: 10, value: P, format: (v) => `${v} кН`, onInput: (v) => { P = v; recompute(); } });
  const posSlider = ui.slider({ label: 'Узел приложения', min: 1, max: 9, step: 1, value: loadNode, format: (v) => `№ ${v}`, onInput: (v) => { loadNode = Math.min(v, panels - 1); recompute(); } });
  const valCtl = ui.toggle({ label: 'Подписи усилий, кН', value: true, onChange: (v) => { showValues = v; draw(); } });
  const defCtl = ui.toggle({ label: 'Прогиб (сильно преувеличен)', value: false, onChange: (v) => { showDeformed = v; draw(); } });
  const maxT = ui.readout('Макс. растяжение');
  const maxC = ui.readout('Макс. сжатие');
  const reac = ui.readout('Реакции опор');
  ui.hint('Кликни по нижнему узлу, чтобы переставить груз.');

  function loads() {
    if (mode === 'uniform') {
      const per = P / (panels - 1);
      return Array.from({ length: panels - 1 }, (_, i) => [i + 1, per]);
    }
    return [[loadNode, P]];
  }

  function recompute() {
    result = solve(truss, loads());
    const t = Math.max(0, ...result.forces), cmp = Math.min(0, ...result.forces);
    maxT.set(`${t.toFixed(1)} кН`);
    maxC.set(`${Math.abs(cmp).toFixed(1)} кН`);
    reac.set(`${result.reactions[1].toFixed(1)} / ${result.reactions[2].toFixed(1)} кН`);
    draw();
  }

  let view = { s: 1, ox: 0, oy: 0 };
  function draw() {
    if (!result) return;
    const W = size.w, H = size.h;
    const fg = cssVar('--fg'), muted = cssVar('--muted'), tens = cssVar('--tension'), comp = cssVar('--compression');
    c.clearRect(0, 0, W, H);

    const left = W > 760 ? 310 : 0; // место под панель управления слева
    const s = Math.min((W - left - 80) / truss.span, (H - 220) / truss.h, 120);
    view = { s, ox: left + (W - left - truss.span * s) / 2, oy: H / 2 + (truss.h * s) / 2 };
    const X = (x) => view.ox + x * s, Y = (y) => view.oy - y * s;

    const { u, forces, reactions } = result;
    const maxU = Math.max(1e-9, ...u.map(Math.abs));
    const k = showDeformed ? (0.35 * truss.h) / maxU : 0;
    const np = truss.nodes.map(([x, y], i) => [X(x + u[2 * i] * k), Y(y + u[2 * i + 1] * k)]);

    // стержни
    const maxF = Math.max(1e-9, ...forces.map(Math.abs));
    truss.members.forEach((m, i) => {
      const f = forces[i];
      const zero = Math.abs(f) < 1e-6 * maxF + 1e-9;
      c.strokeStyle = zero ? muted : f > 0 ? tens : comp;
      c.lineWidth = zero ? 1.5 : 2 + 7 * (Math.abs(f) / maxF);
      c.setLineDash(zero ? [5, 5] : []);
      c.beginPath(); c.moveTo(...np[m.a]); c.lineTo(...np[m.b]); c.stroke();
    });
    c.setLineDash([]);

    // подсветка
    if (hl) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
      c.strokeStyle = '#f5a524'; c.globalAlpha = 0.35 + 0.45 * pulse; c.lineWidth = 16; c.lineCap = 'round';
      const iMaxT = forces.indexOf(Math.max(...forces)), iMaxC = forces.indexOf(Math.min(...forces));
      truss.members.forEach((m, i) => {
        const on = m.kind === hl || (hl === 'max-tension' && i === iMaxT) || (hl === 'max-compression' && i === iMaxC)
          || (hl === 'top' && m.kind === 'верхний пояс') || (hl === 'bottom' && m.kind === 'нижний пояс') || (hl === 'diagonal' && m.kind === 'раскос');
        if (on) { c.beginPath(); c.moveTo(...np[m.a]); c.lineTo(...np[m.b]); c.stroke(); }
      });
      c.fillStyle = '#f5a524';
      if (hl === 'supports') [np[0], np[panels]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y + 12, 24, 0, Math.PI * 2); c.fill(); });
      if (hl === 'load') loads().forEach(([n]) => { const [x, y] = np[n]; c.beginPath(); c.arc(x, y - 40, 22, 0, Math.PI * 2); c.fill(); });
      c.globalAlpha = 1; c.lineCap = 'butt';
    }

    // узлы
    np.forEach(([x, y]) => { c.fillStyle = fg; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); });

    // подписи усилий
    if (showValues) {
      c.font = '11px ui-monospace, Menlo, monospace';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      truss.members.forEach((m, i) => {
        const x = (np[m.a][0] + np[m.b][0]) / 2, y = (np[m.a][1] + np[m.b][1]) / 2;
        const txt = (forces[i] > 0 ? '+' : '') + forces[i].toFixed(0);
        const tw = c.measureText(txt).width + 6;
        c.fillStyle = cssVar('--surface'); c.fillRect(x - tw / 2, y - 8, tw, 16);
        c.fillStyle = fg; c.fillText(txt, x, y);
      });
      c.textAlign = 'start'; c.textBaseline = 'alphabetic';
    }

    // опоры
    const [lx, ly] = np[0], [rx, ry] = np[panels];
    c.strokeStyle = fg; c.fillStyle = muted; c.lineWidth = 1.5;
    tri(lx, ly); tri(rx, ry);
    c.beginPath(); c.arc(rx - 7, ry + 24, 4, 0, Math.PI * 2); c.arc(rx + 7, ry + 24, 4, 0, Math.PI * 2); c.stroke();
    // реакции
    c.strokeStyle = cssVar('--accent'); c.fillStyle = cssVar('--accent'); c.lineWidth = 2;
    c.font = '12px ui-monospace, Menlo, monospace';
    c.textAlign = 'center';
    arrow(c, lx, ly + 75, lx, ly + 36); c.fillText(`R = ${reactions[1].toFixed(1)}`, lx, ly + 92);
    arrow(c, rx, ry + 75, rx, ry + 36); c.fillText(`R = ${reactions[2].toFixed(1)}`, rx, ry + 92);
    c.textAlign = 'start';

    // нагрузки
    c.strokeStyle = tens; c.fillStyle = tens;
    for (const [node, val] of loads()) {
      const [x, y] = np[node];
      const len = mode === 'uniform' ? 40 : 70;
      arrow(c, x, y - len - 10, x, y - 8);
      c.fillText(`${val.toFixed(mode === 'uniform' ? 1 : 0)}`, x + 6, y - len);
    }

    // легенда
    c.font = '12px system-ui, sans-serif';
    const ly2 = H - 18;
    legend(W - 330, ly2, tens, 'растяжение (+)');
    legend(W - 210, ly2, comp, 'сжатие (−)');
    legend(W - 100, ly2, muted, 'нулевой', true);

    function tri(x, y) {
      c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x - 12, y + 19); c.lineTo(x + 12, y + 19); c.closePath(); c.fill(); c.stroke();
    }
    function legend(x, y, color, text, dashed) {
      c.strokeStyle = color; c.lineWidth = 4; c.setLineDash(dashed ? [4, 4] : []);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22, y); c.stroke(); c.setLineDash([]);
      c.fillStyle = muted; c.fillText(text, x + 28, y + 4);
    }
  }

  function onClick(ev) {
    const r = canvas.getBoundingClientRect();
    const mx = ev.clientX - r.left, my = ev.clientY - r.top;
    for (let i = 1; i < panels; i++) {
      const [x, y] = truss.nodes[i];
      if (Math.hypot(view.ox + x * view.s - mx, view.oy - y * view.s - my) < 18) {
        loadNode = i; posSlider.set(i); mode === 'point' && recompute();
        return;
      }
    }
  }
  canvas.addEventListener('click', onClick);

  // перерисовка при смене темы
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', draw);

  const tunables = {
    panels: { get: () => panels, set: (v) => { panels = Math.min(10, Math.max(3, Math.round(v))); panelSlider.set(panels); truss = buildTruss(panels); loadNode = Math.min(loadNode, panels - 1); posSlider.set(loadNode); recompute(); } },
    load: { get: () => P, set: (v) => { P = Math.min(300, Math.max(10, Number(v))); pCtl.set(P); recompute(); } },
    mode: { get: () => mode, set: (v) => { mode = v === 'uniform' ? 'uniform' : 'point'; modeCtl.set(mode); recompute(); } },
    loadNode: { get: () => loadNode, set: (v) => { loadNode = Math.min(panels - 1, Math.max(1, Math.round(v))); posSlider.set(loadNode); recompute(); } },
    showValues: { get: () => showValues, set: (v) => { showValues = !!v; valCtl.set(showValues); draw(); } },
    deformed: { get: () => showDeformed, set: (v) => { showDeformed = !!v; defCtl.set(showDeformed); draw(); } },
  };
  const api = {
    describe: () => ({
      scene: 'truss',
      params: Object.fromEntries(Object.entries(tunables).map(([k, p]) => [k, p.get()])),
      units: { load: 'кН' },
      results: {
        maxTension: Number(Math.max(0, ...result.forces).toFixed(1)),
        maxCompression: Number(Math.abs(Math.min(0, ...result.forces)).toFixed(1)),
        reactions: [Number(result.reactions[1].toFixed(1)), Number(result.reactions[2].toFixed(1))],
      },
      highlightTargets: ['top', 'bottom', 'diagonal', 'max-tension', 'max-compression', 'supports', 'load'],
    }),
    setParam(name, value) {
      if (!tunables[name]) return false;
      tunables[name].set(value === 'true' ? true : value === 'false' ? false : value);
      return true;
    },
    highlight(target, { duration = 2500 } = {}) {
      clearTimeout(hlTimer); cancelAnimationFrame(anim);
      hl = target || null;
      const tick = () => { draw(); if (hl) anim = requestAnimationFrame(tick); };
      tick();
      if (hl && duration > 0) hlTimer = setTimeout(() => { hl = null; }, duration);
      return true;
    },
  };

  recompute();
  return {
    api,
    dispose() { clearTimeout(hlTimer); cancelAnimationFrame(anim); canvas.removeEventListener('click', onClick); mq.removeEventListener('change', draw); disposeCanvas(); },
  };
}
