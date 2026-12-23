// The tiles. One geometric drawing per project on a 100 × 100 grid, in the five colours of the old
// ceramic glazes: cobalt, copper, manganese, antimony and iron. `fondo` paints the tile; the plate
// under it stays neutral, so no text ever sits on a drawing.
export const colores = {
  cobalto: '#1f45b8', cobre: '#0c7a5b', manganeso: '#4a2350', antimonio: '#f6bd27', hierro: '#ef6a2e',
  blanco: '#fbfcfd', cielo: '#a9c8ff', menta: '#a8e0c8', rosa: '#f2b3cf', tinta: '#221a2b',
};
const c = colores;

const circulo = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const caja = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const ola = (y, f) => `<path d="M-10 ${y}q15-16 30 0t30 0t30 0t30 0V${y + 13}q-15 16-30 0t-30 0t-30 0t-30 0Z" fill="${f}"/>`;
const arco = (x, y, r, f) => `<path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0Z" fill="${f}"/>`;

const dibujos = {
  // One way in, and the apps around it.
  unho: [c.blanco, [
    `<path d="M0 0h34a34 34 0 0 1-34 34Z" fill="${c.cobalto}"/>`,
    `<path d="M100 0v34a34 34 0 0 1-34-34Z" fill="${c.hierro}"/>`,
    `<path d="M100 100h-34a34 34 0 0 1 34-34Z" fill="${c.cobre}"/>`,
    `<path d="M0 100v-34a34 34 0 0 1 34 34Z" fill="${c.antimonio}"/>`,
    circulo(50, 50, 28, c.manganeso), circulo(50, 50, 14, c.blanco),
  ]],
  // «Ona» means wave.
  ona: [c.cobalto, [ola(10, c.cielo), ola(36, c.blanco), ola(62, c.cielo), ola(88, c.blanco)]],
  // A shelf with one thing missing.
  stock: [c.cobre, [0, 1, 2].flatMap((f) => [0, 1, 2].map((k) => (f === 1 && k === 1
    ? `<rect x="40" y="40" width="20" height="20" rx="3" fill="none" stroke="${c.menta}" stroke-width="2.5" stroke-dasharray="5 4"/>`
    : caja(9 + k * 29, 9 + f * 29, 24, 24, (f + k) % 2 ? c.menta : c.antimonio, 3))))],
  // Plates, half of them served.
  caterings: [c.hierro, [[25, 25], [75, 25], [25, 75], [75, 75]].flatMap(([x, y], i) => [
    circulo(x, y, 21, c.blanco),
    `<path d="M${x - 14} ${y}a14 14 0 0 1 28 0Z" fill="${c.manganeso}" transform="rotate(${[45, 135, -45, -135][i]} ${x} ${y})"/>`,
  ])],
  // A week of shifts.
  personal: [c.antimonio, [
    caja(8, 10, 46, 14, c.manganeso, 2), caja(60, 10, 32, 14, c.blanco, 2),
    caja(8, 32, 22, 14, c.blanco, 2), caja(36, 32, 56, 14, c.cobalto, 2),
    caja(8, 54, 62, 14, c.hierro, 2), caja(76, 54, 16, 14, c.blanco, 2),
    caja(8, 76, 34, 14, c.blanco, 2), caja(48, 76, 44, 14, c.manganeso, 2),
  ]],
  // Open books.
  onia: [c.manganeso, [2, 34, 66].flatMap((y, i) => [
    `<path d="M50 ${y + 12}L8 ${y}V${y + 20}L50 ${y + 32}Z" fill="${i % 2 ? c.blanco : c.rosa}"/>`,
    `<path d="M50 ${y + 12}L92 ${y}V${y + 20}L50 ${y + 32}Z" fill="${i % 2 ? c.rosa : c.blanco}"/>`,
  ])],
  // An echo.
  eco: [c.cielo, [[92, c.cobalto], [74, c.cielo], [56, c.cobalto], [38, c.cielo], [20, c.hierro]]
    .map(([r, f]) => circulo(0, 100, r, f))],
  // A bridge.
  classbridge: [c.blanco, [
    caja(0, 0, 100, 14, c.cobalto),
    ...[0, 50].flatMap((x) => [
      `<path d="M${x} 14h50v36h-5a20 20 0 0 0-40 0h-5Z" fill="${c.hierro}"/>`,
      `<path d="M${x} 64h50v36h-5a20 20 0 0 0-40 0h-5Z" fill="${c.cobalto}"/>`,
    ]),
    caja(0, 50, 100, 14, c.antimonio), arco(25, 50, 9, c.cobalto), arco(75, 50, 9, c.cobalto), arco(25, 100, 9, c.hierro), arco(75, 100, 9, c.hierro),
  ]],
  // Six large buttons.
  inicio: [c.menta, [[27, 18], [73, 18], [27, 50], [73, 50], [27, 82], [73, 82]]
    .map(([x, y], i) => `<rect x="${x - 19}" y="${y - 13}" width="38" height="26" rx="13" fill="${[c.cobre, c.blanco, c.blanco, c.cobalto, c.hierro, c.blanco][i]}"/>`)],
};

export const fondo = (slug) => dibujos[slug][0];
export const dibujo = (slug) => dibujos[slug][1].join('');
export const pieza = (slug, atributos = '') =>
  `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"${atributos}><rect width="100" height="100" fill="${fondo(slug)}"/>${dibujo(slug)}</svg>`;

// The site's own mark: four quarter tiles making a circle, in four glazes.
export const marca = `<path d="M0 0h50v50H0Z" fill="${c.cobalto}"/><path d="M50 0h50v50H50Z" fill="${c.antimonio}"/><path d="M0 50h50v50H0Z" fill="${c.hierro}"/><path d="M50 50h50v50H50Z" fill="${c.cobre}"/>`
  + `<path d="M50 12A38 38 0 0 0 12 50h38Z" fill="${c.blanco}"/><path d="M88 50A38 38 0 0 0 50 12v38Z" fill="${c.manganeso}"/><path d="M12 50a38 38 0 0 0 38 38V50Z" fill="${c.manganeso}"/><path d="M50 88a38 38 0 0 0 38-38H50Z" fill="${c.blanco}"/>`;
