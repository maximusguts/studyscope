// Данные молекул. Координаты — в ангстремах (Å), длины связей и углы реальные.
// bonds: [индекс атома, индекс атома, кратность]
// lonePairs: неподелённые электронные пары — [индекс атома, направление]
// angle: три атома, между которыми показываем валентный угол

export const ELEMENTS = {
  H: { name: 'Водород', color: 0xf4f4f4, r: 0.25, vdw: 1.10, wiki: 'hydrogen' },
  C: { name: 'Углерод', color: 0x4a4a4a, r: 0.36, vdw: 1.70, wiki: 'carbon' },
  N: { name: 'Азот', color: 0x3a5bf0, r: 0.35, vdw: 1.55, wiki: 'nitrogen' },
  O: { name: 'Кислород', color: 0xe8382d, r: 0.35, vdw: 1.52, wiki: 'oxygen' },
};

const rad = (d) => (d * Math.PI) / 180;

// Пирамида AH3: атом в начале координат, три H ниже, углы H–A–H = angle.
function pyramidal(bond, angleDeg) {
  const hh = 2 * bond * Math.sin(rad(angleDeg) / 2);
  const r = hh / Math.sqrt(3);
  const h = Math.sqrt(bond * bond - r * r);
  return [0, 1, 2].map((k) => {
    const a = rad(90 + k * 120);
    return [r * Math.cos(a), -h, r * Math.sin(a)];
  });
}

function bent(bond, angleDeg) {
  const half = rad(angleDeg) / 2;
  return [
    [-bond * Math.sin(half), -bond * Math.cos(half), 0],
    [bond * Math.sin(half), -bond * Math.cos(half), 0],
  ];
}

const t = 1.09 / Math.sqrt(3); // C–H 1.09 Å, вершины тетраэдра
const nh3 = pyramidal(1.01, 107.8);
const h2o = bent(0.96, 104.5);

export const MOLECULES = {
  h2o: {
    name: 'Вода, H₂O',
    atoms: [
      { el: 'O', p: [0, 0, 0] },
      { el: 'H', p: h2o[0] },
      { el: 'H', p: h2o[1] },
    ],
    bonds: [[0, 1, 1], [0, 2, 1]],
    lonePairs: [[0, [0, 0.58, 0.81]], [0, [0, 0.58, -0.81]]],
    angle: [1, 0, 2],
  },
  nh3: {
    name: 'Аммиак, NH₃',
    atoms: [{ el: 'N', p: [0, 0, 0] }, ...nh3.map((p) => ({ el: 'H', p }))],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
    lonePairs: [[0, [0, 1, 0]]],
    angle: [1, 0, 2],
  },
  ch4: {
    name: 'Метан, CH₄',
    atoms: [
      { el: 'C', p: [0, 0, 0] },
      { el: 'H', p: [t, t, t] },
      { el: 'H', p: [t, -t, -t] },
      { el: 'H', p: [-t, t, -t] },
      { el: 'H', p: [-t, -t, t] },
    ],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    lonePairs: [],
    angle: [1, 0, 2],
  },
  co2: {
    name: 'Углекислый газ, CO₂',
    atoms: [
      { el: 'C', p: [0, 0, 0] },
      { el: 'O', p: [-1.16, 0, 0] },
      { el: 'O', p: [1.16, 0, 0] },
    ],
    bonds: [[0, 1, 2], [0, 2, 2]],
    lonePairs: [],
    angle: [1, 0, 2],
  },
};
