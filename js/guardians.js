// guardians.js: original drawings. A mask for each tower floor, built from its number, and the level crest.
// Functions return [tag, attributes] pairs; app.js turns them into SVG.

const NAMES = ['The Pale Warden', 'Ashmaw', 'The Hollow Matron', 'Old Tallow', 'The Nine-Stitched', 'Gravelthroat', 'The Lantern Eater', 'Sister Rust',
  'The Quiet Bailiff', 'Thornjaw', 'The Drowned Porter', 'Cinderbrow', 'The Moth Abbot', 'Splintertooth', 'The Salt Widow', 'Mortar and Pestle', 'The Last Orderly'];
export const guardianName = (index) => NAMES[index % NAMES.length];

const HORNS = ['M22 40Q2 30 8 4q10 16 28 20Z', 'M30 30Q18 14 24 0q8 12 18 18Z', 'M20 46Q0 48-2 26q12 8 26 8Z', 'M28 34 14 10l10 4 2-12 14 24Z', ''];
const FACES = ['M50 14 80 34 76 68 50 96 24 68 20 34Z', 'M50 12c22 0 32 16 30 34-2 24-18 48-30 50-12-2-28-26-30-50-2-18 8-34 30-34Z', 'M26 20h48l8 30-14 24-6 20H38l-6-20-14-24Z', 'M50 10 72 24l10 28-16 16-4 24H38l-4-24-16-16 10-28Z'];
const EYES = ['M28 46 44 52 42 58 30 54Z', 'M30 44q8-6 14 6-10 6-14-6Z', 'M28 48h16v5H28Z', 'M29 42l14 12-12 2Z'];
const JAWS = ['M36 72h28l-4 8-4-5-3 7-3-7-3 7-3-7-4 5Z', 'M38 74q12 8 24 0l-3 7H41Z', 'M34 70l32 0-6 5H40Z M42 78h16v3H42Z', 'M40 70h4v12h-4Z M48 70h4v14h-4Z M56 70h4v12h-4Z'];
const SKINS = [['#7d2f3b', '#a8485a', '#ffcf6b'], ['#2f5d5a', '#4a8782', '#ffb35c'], ['#6b5426', '#977a3b', '#ff7a5c'], ['#3f4a63', '#63718f', '#ffd98a'], ['#5a3a2a', '#875a41', '#8fe0c4']];

/** index picks the mask. fallen: split and grey. damage 0 to 1: cracks appear as topics are completed. */
export function guardian(index, fallen = false, damage = 0) {
  const [dark, light, glow] = fallen ? ['#3a4441', '#56625e', '#1a2320'] : SKINS[index % SKINS.length];
  const mirror = { transform: 'translate(100 0) scale(-1 1)' };
  const horn = HORNS[(index * 3 + 1) % HORNS.length];
  const eye = EYES[(index * 5 + 2) % EYES.length];
  const parts = [];
  if (horn) parts.push(['path', { d: horn, fill: light }], ['path', { d: horn, fill: light, ...mirror }]);
  parts.push(['path', { d: FACES[index % FACES.length], fill: dark, stroke: light, 'stroke-width': 3, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M50 16v52', stroke: light, 'stroke-width': index % 2 ? 6 : 3, fill: 'none' }],
    ['path', { d: `M30 ${38 - (index % 3) * 2}l18 6`, stroke: light, 'stroke-width': 4, 'stroke-linecap': 'round' }],
    ['path', { d: `M30 ${38 - (index % 3) * 2}l18 6`, stroke: light, 'stroke-width': 4, 'stroke-linecap': 'round', ...mirror }],
    ['path', { d: eye, fill: glow, class: 'eye' }], ['path', { d: eye, fill: glow, class: 'eye', ...mirror }],
    ['path', { d: JAWS[(index * 7 + 1) % JAWS.length], fill: glow, opacity: 0.85 }]);
  if (index % 4 === 0) parts.push(['circle', { cx: 50, cy: 28, r: 4.5, fill: glow }]);
  const crack = { fill: 'none', stroke: '#0c1513', 'stroke-width': 3, 'stroke-linejoin': 'bevel' };
  if (!fallen && damage > 0) parts.push(['path', { d: 'M66 15l-7 10 6 6-5 8', ...crack }]);
  if (!fallen && damage >= 0.35) parts.push(['path', { d: 'M27 60l9 3 3 8 8 2', ...crack }]);
  if (!fallen && damage >= 0.65) parts.push(['path', { d: 'M75 52l-9 6 2 9-11 8 1 9', ...crack }], ['path', { d: 'M36 18l5 9-6 5', ...crack }]);
  if (fallen) parts.push(['path', { d: 'M58 8 48 30l10 12-14 18 10 12-8 24', fill: 'none', stroke: '#0c1513', 'stroke-width': 4, 'stroke-linejoin': 'bevel' }]);
  return parts;
}

/** Brass crest with two crossed scalpels. The level number is drawn over it by the page. */
export function crest() {
  const blade = 'M8 92 58 40l6 6L16 98Z';
  const tip = 'M58 40Q74 18 94 10 86 32 64 46Z';
  const mirror = { transform: 'translate(100 0) scale(-1 1)' };
  return [
    ['path', { d: blade, fill: '#8a6a2a' }], ['path', { d: blade, fill: '#8a6a2a', ...mirror }],
    ['path', { d: tip, fill: '#dfe9e6' }], ['path', { d: tip, fill: '#dfe9e6', ...mirror }],
    ['path', { d: 'M50 12 82 24v28c0 18-14 30-32 38-18-8-32-20-32-38V24Z', fill: '#17302b', stroke: '#e0ab48', 'stroke-width': 4, 'stroke-linejoin': 'round' }],
    ['path', { d: 'M50 20 75 29v23c0 14-11 23-25 30-14-7-25-16-25-30V29Z', fill: 'none', stroke: '#8a6a2a', 'stroke-width': 1.5 }],
  ];
}
