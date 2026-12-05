// Математический маятник (2D): точное уравнение θ'' = −(g/L)·sin θ
// и, для сравнения, линейная модель малых колебаний θ = θ₀·cos(ωt).
import { createCanvas, cssVar } from '../ui.js';

const DEG = Math.PI / 180;

export function mount(el, params, ui) {
  const { ctx: c, size, dispose: disposeCanvas } = createCanvas(el);

  let L = params.length ?? 1;
  let g = 9.81;
  let amp = (params.amplitude ?? 20) * DEG;
  let damping = false;
  let ghost = false;
  let paused = false;
  let hl = null, hlTimer = 0; // подсветка: 'bob' | 'string' | 'graph' | 'gravity' | 'pivot'

  let th, w, t, lastCross, measured, history;
  function reset() {
    th = amp; w = 0; t = 0; lastCross = null; measured = null; history = [];
    tMeasured.set('—');
    tFormula.set(`${(2 * Math.PI * Math.sqrt(L / g)).toFixed(3)} с`);
  }

  ui.title('Маятник');
  const ctl = {};
  ctl.length = ui.slider({ label: 'Длина нити L', min: 0.2, max: 3, step: 0.05, value: L, format: (v) => `${v.toFixed(2)} м`, onInput: (v) => { L = v; reset(); } });
  ctl.g = ui.select({
    label: 'Где качаем',
    value: '9.81',
    options: [
      { value: '9.81', label: 'Земля — 9,81 м/с²' },
      { value: '1.62', label: 'Луна — 1,62 м/с²' },
      { value: '3.71', label: 'Марс — 3,71 м/с²' },
      { value: '24.79', label: 'Юпитер — 24,79 м/с²' },
    ],
    onChange: (v) => { g = Number(v); reset(); },
  });
  ctl.amplitude = ui.slider({ label: 'Начальный угол θ₀', min: 5, max: 170, step: 1, value: amp / DEG, format: (v) => `${v}°`, onInput: (v) => { amp = v * DEG; reset(); } });
  ctl.damping = ui.toggle({ label: 'Сопротивление воздуха', value: false, onChange: (v) => { damping = v; } });
  ctl.ghost = ui.toggle({ label: 'Призрак: модель малых углов', value: false, onChange: (v) => { ghost = v; } });
  const tFormula = ui.readout('T = 2π√(L/g)');
  const tMeasured = ui.readout('T измеренный');
  ui.button({ label: 'Пауза / продолжить', onClick: () => { paused = !paused; } });
  reset();

  // Полушаговый (симплектический) Эйлер с мелким шагом — устойчив и достаточно точен.
  function step(dt) {
    const h = 1 / 2000;
    for (let s = 0; s < Math.round(dt / h); s++) {
      const prev = th;
      const a = -(g / L) * Math.sin(th) - (damping ? 0.25 * w : 0);
      w += a * h;
      th += w * h;
      t += h;
      if (prev < 0 && th >= 0) { // проход через низ в одну сторону = один период
        if (lastCross !== null) { measured = t - lastCross; tMeasured.set(`${measured.toFixed(3)} с`); }
        lastCross = t;
      }
    }
    history.push([t, th]);
    while (history.length && history[0][0] < t - 10) history.shift();
  }

  function draw() {
    const W = size.w, H = size.h;
    const fg = cssVar('--fg'), muted = cssVar('--muted'), accent = cssVar('--accent'), border = cssVar('--border');
    c.clearRect(0, 0, W, H);

    const graphH = Math.min(150, H * 0.28);
    const areaH = H - graphH - 20;
    const pivot = { x: W > 760 ? W / 2 + 120 : W / 2, y: 30 };
    const ppm = Math.max(20, (areaH - 50) / 3.1); // пикселей на метр: 3 м помещается всегда

    // потолок
    c.strokeStyle = muted; c.lineWidth = 2;
    c.beginPath(); c.moveTo(pivot.x - 60, pivot.y); c.lineTo(pivot.x + 60, pivot.y); c.stroke();
    for (let x = -60; x < 60; x += 10) { c.beginPath(); c.moveTo(pivot.x + x, pivot.y); c.lineTo(pivot.x + x + 8, pivot.y - 8); c.stroke(); }

    const bob = (angle) => ({ x: pivot.x + Math.sin(angle) * L * ppm, y: pivot.y + Math.cos(angle) * L * ppm });

    // траектория (дуга амплитуды)
    c.strokeStyle = border; c.setLineDash([4, 6]); c.lineWidth = 1;
    c.beginPath(); c.arc(pivot.x, pivot.y, L * ppm, Math.PI / 2 - amp, Math.PI / 2 + amp); c.stroke();
    c.setLineDash([]);

    // призрак линейной модели
    const omega = Math.sqrt(g / L);
    const thLin = amp * Math.cos(omega * t);
    if (ghost) {
      const p = bob(thLin);
      c.globalAlpha = 0.35; c.strokeStyle = fg; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(pivot.x, pivot.y); c.lineTo(p.x, p.y); c.stroke();
      c.fillStyle = muted; c.beginPath(); c.arc(p.x, p.y, 14, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }

    // нить и груз
    const p = bob(th);
    const glow = cssVar('--glow') || '#f5a524';
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
    if (hl === 'string') { c.strokeStyle = glow; c.lineWidth = 8; c.globalAlpha = 0.3 + 0.4 * pulse; c.beginPath(); c.moveTo(pivot.x, pivot.y); c.lineTo(p.x, p.y); c.stroke(); c.globalAlpha = 1; }
    if (hl === 'bob') { c.fillStyle = glow; c.globalAlpha = 0.3 + 0.4 * pulse; c.beginPath(); c.arc(p.x, p.y, 28, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    if (hl === 'pivot') { c.fillStyle = glow; c.globalAlpha = 0.3 + 0.4 * pulse; c.beginPath(); c.arc(pivot.x, pivot.y, 16, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    c.strokeStyle = fg; c.lineWidth = 2;
    c.beginPath(); c.moveTo(pivot.x, pivot.y); c.lineTo(p.x, p.y); c.stroke();
    c.fillStyle = accent; c.beginPath(); c.arc(p.x, p.y, 16, 0, Math.PI * 2); c.fill();
    c.fillStyle = fg; c.beginPath(); c.arc(pivot.x, pivot.y, 4, 0, Math.PI * 2); c.fill();

    // вектор силы тяжести и подпись угла
    c.strokeStyle = cssVar('--tension'); c.fillStyle = cssVar('--tension'); c.lineWidth = hl === 'gravity' ? 4 + 2 * pulse : 2;
    arrow(c, p.x, p.y, p.x, p.y + 50);
    c.font = '12px ui-monospace, Menlo, monospace';
    c.fillText('mg', p.x + 6, p.y + 48);
    c.fillStyle = muted;
    c.fillText(`θ = ${(th / DEG).toFixed(1)}°   t = ${t.toFixed(1)} с`, pivot.x + 70, pivot.y + 4);

    // график θ(t) за последние 10 секунд
    const gy = H - graphH - 10, gx = 16, gw = W - 32;
    c.strokeStyle = hl === 'graph' ? glow : border; c.lineWidth = hl === 'graph' ? 2 + 2 * pulse : 1;
    c.strokeRect(gx, gy, gw, graphH);
    c.lineWidth = 1; c.strokeStyle = border;
    c.beginPath(); c.moveTo(gx, gy + graphH / 2); c.lineTo(gx + gw, gy + graphH / 2); c.stroke();
    c.fillStyle = muted; c.fillText('θ(t), последние 10 с', gx + 8, gy + 16);
    const maxA = Math.max(amp, 0.1);
    const X = (tt) => gx + gw - ((t - tt) / 10) * gw;
    const Y = (a) => gy + graphH / 2 - (a / maxA) * (graphH / 2 - 8);
    if (ghost) {
      c.strokeStyle = muted; c.setLineDash([3, 4]); c.beginPath();
      history.forEach(([tt], i) => { const y = Y(amp * Math.cos(omega * tt)); i ? c.lineTo(X(tt), y) : c.moveTo(X(tt), y); });
      c.stroke(); c.setLineDash([]);
    }
    c.strokeStyle = accent; c.lineWidth = 2; c.beginPath();
    history.forEach(([tt, a], i) => (i ? c.lineTo(X(tt), Y(a)) : c.moveTo(X(tt), Y(a))));
    c.stroke();
  }

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) step(dt);
    draw();
  };
  raf = requestAnimationFrame(loop);

  const tunables = {
    length: { get: () => L, set: (v) => { L = Math.min(3, Math.max(0.2, Number(v))); ctl.length.set(L); reset(); } },
    g: { get: () => g, set: (v) => { g = Number(v); ctl.g.set(String(v)); reset(); } },
    amplitude: { get: () => Math.round(amp / DEG), set: (v) => { amp = Math.min(170, Math.max(5, Number(v))) * DEG; ctl.amplitude.set(amp / DEG); reset(); } },
    damping: { get: () => damping, set: (v) => { damping = !!v; ctl.damping.set(damping); } },
    ghost: { get: () => ghost, set: (v) => { ghost = !!v; ctl.ghost.set(ghost); } },
    paused: { get: () => paused, set: (v) => { paused = !!v; } },
  };
  const api = {
    describe: () => ({
      scene: 'pendulum',
      params: Object.fromEntries(Object.entries(tunables).map(([k, p]) => [k, p.get()])),
      units: { length: 'м', g: 'м/с²', amplitude: 'градусы' },
      state: { angleDeg: Number((th / DEG).toFixed(1)), t: Number(t.toFixed(2)), periodFormula: Number((2 * Math.PI * Math.sqrt(L / g)).toFixed(3)), periodMeasured: measured && Number(measured.toFixed(3)) },
      highlightTargets: ['bob', 'string', 'pivot', 'gravity', 'graph'],
    }),
    setParam(name, value) {
      if (!tunables[name]) return false;
      tunables[name].set(value === 'true' ? true : value === 'false' ? false : value);
      return true;
    },
    highlight(target, { duration = 2500 } = {}) {
      clearTimeout(hlTimer);
      hl = target || null;
      if (hl && duration > 0) hlTimer = setTimeout(() => { hl = null; }, duration);
      return true;
    },
  };

  return { api, dispose() { clearTimeout(hlTimer); cancelAnimationFrame(raf); disposeCanvas(); } };
}

export function arrow(c, x1, y1, x2, y2, head = 8) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.beginPath();
  c.moveTo(x2, y2);
  c.lineTo(x2 - head * Math.cos(a - 0.4), y2 - head * Math.sin(a - 0.4));
  c.lineTo(x2 - head * Math.cos(a + 0.4), y2 - head * Math.sin(a + 0.4));
  c.closePath(); c.fill();
}
