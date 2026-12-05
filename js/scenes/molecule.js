// 3D-модель молекулы на three.js: вращение мышью, клик по атому — статья в вики.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { MOLECULES, ELEMENTS } from './molecules.js';

export function mount(el, params, ui, ctx) {
  const mol = MOLECULES[params.molecule];
  if (!mol) throw new Error(`нет данных для молекулы «${params.molecule}»`);

  // --- сцена, камера, рендер ---
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0.6, 0.8, 5.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = 'label-layer';
  el.appendChild(labels.domElement);

  const tip = document.createElement('div');
  tip.className = 'hover-tip';
  tip.hidden = true;
  el.appendChild(tip);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x50586a, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.2;
  controls.minDistance = 2;
  controls.maxDistance = 12;

  // --- геометрия молекулы ---
  const center = new THREE.Vector3();
  mol.atoms.forEach((a) => center.add(new THREE.Vector3(...a.p)));
  center.divideScalar(mol.atoms.length);
  const pos = mol.atoms.map((a) => new THREE.Vector3(...a.p).sub(center));

  const disposables = [];
  const track = (x) => (disposables.push(x), x);

  const root = new THREE.Group();
  scene.add(root);

  const sphereGeo = track(new THREE.SphereGeometry(1, 48, 32));
  const atomMeshes = mol.atoms.map((a, i) => {
    const e = ELEMENTS[a.el];
    const mat = track(new THREE.MeshStandardMaterial({ color: e.color, roughness: 0.35, metalness: 0.05 }));
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.position.copy(pos[i]);
    mesh.userData = { el: a.el };
    const div = document.createElement('div');
    div.className = 'atom-label';
    div.textContent = a.el;
    mesh.add(new CSS2DObject(div));
    root.add(mesh);
    return mesh;
  });

  const bonds = new THREE.Group();
  root.add(bonds);
  const bondGeo = track(new THREE.CylinderGeometry(1, 1, 1, 20));
  const bondMat = track(new THREE.MeshStandardMaterial({ color: 0xb9bfca, roughness: 0.5 }));
  const up = new THREE.Vector3(0, 1, 0);
  for (const [i, j, order = 1] of mol.bonds) {
    const a = pos[i], b = pos[j];
    const d = b.clone().sub(a);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    let perp = new THREE.Vector3(0, 0, 1).cross(d);
    if (perp.lengthSq() < 1e-6) perp = new THREE.Vector3(0, 1, 0).cross(d);
    perp.normalize();
    const offsets = order === 1 ? [0] : order === 2 ? [-0.09, 0.09] : [-0.13, 0, 0.13];
    const thick = order === 1 ? 0.085 : 0.05;
    for (const o of offsets) {
      const cyl = new THREE.Mesh(bondGeo, bondMat);
      cyl.scale.set(thick, d.length(), thick);
      cyl.position.copy(mid).addScaledVector(perp, o);
      cyl.quaternion.setFromUnitVectors(up, d.clone().normalize());
      bonds.add(cyl);
    }
  }

  // неподелённые пары — полупрозрачные «облака»
  const lonePairs = new THREE.Group();
  root.add(lonePairs);
  const lpMat = track(new THREE.MeshStandardMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.35, roughness: 0.2, depthWrite: false }));
  for (const [i, dir] of mol.lonePairs) {
    const n = new THREE.Vector3(...dir).normalize();
    const lobe = new THREE.Mesh(sphereGeo, lpMat);
    lobe.scale.set(0.2, 0.42, 0.2);
    lobe.position.copy(pos[i]).addScaledVector(n, 0.62);
    lobe.quaternion.setFromUnitVectors(up, n);
    lonePairs.add(lobe);
  }

  // валентный угол — дуга и подпись
  const angleGroup = new THREE.Group();
  root.add(angleGroup);
  let angleDeg = 0;
  if (mol.angle) {
    const [i, c, j] = mol.angle;
    const u = pos[i].clone().sub(pos[c]).normalize();
    const v = pos[j].clone().sub(pos[c]).normalize();
    angleDeg = THREE.MathUtils.radToDeg(u.angleTo(v));
    const pts = [];
    for (let k = 0; k <= 32; k++) {
      const p = new THREE.Vector3().copy(u).lerp(v, k / 32).normalize().multiplyScalar(0.55);
      // для 180° lerp проходит через ноль — ведём дугу через перпендикуляр
      if (angleDeg > 179) {
        const a = Math.PI * (k / 32);
        p.set(-Math.cos(a), Math.sin(a), 0).multiplyScalar(0.55);
      }
      pts.push(p.add(pos[c]));
    }
    const lineGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
    const lineMat = track(new THREE.LineBasicMaterial({ color: 0xf5a524 }));
    angleGroup.add(new THREE.Line(lineGeo, lineMat));
    const div = document.createElement('div');
    div.className = 'angle-label';
    div.textContent = `${angleDeg.toFixed(1)}°`;
    const label = new CSS2DObject(div);
    label.position.copy(pts[16]).sub(pos[c]).multiplyScalar(1.6).add(pos[c]);
    angleGroup.add(label);
  }

  // --- режимы отображения ---
  let mode = 'ball';
  function applyMode() {
    atomMeshes.forEach((m) => {
      const e = ELEMENTS[m.userData.el];
      m.scale.setScalar(mode === 'ball' ? e.r : e.vdw * 0.8);
    });
    bonds.visible = mode === 'ball';
  }
  applyMode();

  ui.title(mol.name);
  const modeCtl = ui.select({
    label: 'Модель',
    value: 'ball',
    options: [
      { value: 'ball', label: 'Шаростержневая' },
      { value: 'fill', label: 'Заполнение пространства' },
    ],
    onChange: (v) => { mode = v; applyMode(); },
  });
  const setLabels = (v) => { labels.domElement.style.display = v ? '' : 'none'; };
  const ctl = {};
  ctl.labels = ui.toggle({ label: 'Подписи атомов', value: true, onChange: setLabels });
  if (mol.lonePairs.length) {
    ctl.lonePairs = ui.toggle({ label: 'Неподелённые пары', value: true, onChange: (v) => { lonePairs.visible = v; } });
  }
  if (mol.angle) {
    ctl.angle = ui.toggle({ label: `Валентный угол (${angleDeg.toFixed(1)}°)`, value: true, onChange: (v) => { angleGroup.visible = v; } });
  }
  ctl.autoRotate = ui.toggle({ label: 'Автовращение', value: true, onChange: (v) => { controls.autoRotate = v; } });
  ui.hint('Тяни мышью — вращать, колесо — масштаб. Кликни по атому, чтобы открыть статью.');

  // --- наведение и клик по атомам ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  let downAt = null;

  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(atomMeshes, false)[0]?.object || null;
  }
  function onMove(ev) {
    const hit = pick(ev);
    if (hovered && hovered !== hit && !glowing.includes(hovered.material)) hovered.material.emissive.setHex(0x000000);
    hovered = hit;
    renderer.domElement.style.cursor = hit ? 'pointer' : '';
    if (hit) {
      if (!glowing.includes(hit.material)) hit.material.emissive.setHex(0x333333);
      const e = ELEMENTS[hit.userData.el];
      const r = el.getBoundingClientRect();
      tip.textContent = `${e.name} (${hit.userData.el}) — нажми, чтобы прочитать`;
      tip.style.left = `${ev.clientX - r.left + 14}px`;
      tip.style.top = `${ev.clientY - r.top + 14}px`;
      tip.hidden = false;
    } else tip.hidden = true;
  }
  const onDown = (ev) => { downAt = [ev.clientX, ev.clientY]; };
  function onUp(ev) {
    if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 5) return;
    const hit = pick(ev);
    if (hit) ctx.openWiki(ELEMENTS[hit.userData.el].wiki);
  }
  const onLeave = () => { tip.hidden = true; };
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointerleave', onLeave);

  // --- размер и цикл ---
  const ro = new ResizeObserver(() => {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(el);

  // --- подсветка (для ссылок в тексте урока и ИИ-ассистента) ---
  const GLOW = new THREE.Color(0xf5a524);
  let glowing = [];          // материалы, которые сейчас светятся
  let glowTimer = 0;
  function targetsOf(target) {
    const t = String(target).trim();
    if (t === 'lone-pairs' || t === 'lonePairs') return [lpMat];
    if (t === 'bonds') return [bondMat];
    if (/^\d+$/.test(t)) return atomMeshes[Number(t)] ? [atomMeshes[Number(t)].material] : [];
    return atomMeshes.filter((m) => m.userData.el.toLowerCase() === t.toLowerCase()).map((m) => m.material);
  }
  function highlight(target, { duration = 2500 } = {}) {
    clearTimeout(glowTimer);
    glowing.forEach((m) => m.emissive.setHex(0x000000));
    glowing = target == null ? [] : targetsOf(target);
    if (target === 'lone-pairs' || target === 'lonePairs') { lonePairs.visible = true; ctl.lonePairs?.set(true); }
    if (target === 'angle') { angleGroup.visible = true; ctl.angle?.set(true); }
    if (duration > 0 && glowing.length) glowTimer = setTimeout(() => highlight(null), duration);
    return glowing.length > 0 || target === 'angle';
  }

  const tunables = {
    mode: { get: () => mode, set: (v) => { mode = v === 'fill' ? 'fill' : 'ball'; modeCtl.set(mode); applyMode(); }, values: ['ball', 'fill'] },
    labels: { get: () => labels.domElement.style.display !== 'none', set: (v) => { setLabels(!!v); ctl.labels.set(!!v); } },
    lonePairs: { get: () => lonePairs.visible, set: (v) => { lonePairs.visible = !!v; ctl.lonePairs?.set(!!v); } },
    angle: { get: () => angleGroup.visible, set: (v) => { angleGroup.visible = !!v; ctl.angle?.set(!!v); } },
    autoRotate: { get: () => controls.autoRotate, set: (v) => { controls.autoRotate = !!v; ctl.autoRotate.set(!!v); } },
  };

  const api = {
    describe: () => ({
      scene: 'molecule',
      title: mol.name,
      atoms: mol.atoms.map((a, i) => ({ index: i, element: a.el, name: ELEMENTS[a.el].name })),
      bondAngleDeg: mol.angle ? Number(angleDeg.toFixed(1)) : null,
      params: Object.fromEntries(Object.entries(tunables).map(([k, p]) => [k, p.get()])),
      highlightTargets: ['символ элемента (O, H, C, N)', 'индекс атома', 'bonds', 'lone-pairs', 'angle'],
    }),
    setParam(name, value) {
      if (!tunables[name]) return false;
      tunables[name].set(value === 'true' ? true : value === 'false' ? false : value);
      return true;
    },
    highlight,
  };

  let raf = 0;
  const loop = (now = 0) => {
    raf = requestAnimationFrame(loop);
    if (glowing.length) {
      const k = 0.35 + 0.35 * Math.sin(now / 160);
      glowing.forEach((m) => m.emissive.copy(GLOW).multiplyScalar(k));
    }
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  };
  loop();

  return {
    api,
    dispose() {
      clearTimeout(glowTimer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      el.innerHTML = '';
    },
  };
}
