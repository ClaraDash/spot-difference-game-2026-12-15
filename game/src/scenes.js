// Twin Lanterns — 12 procedurally drawn scenes. Each scene is a recipe of
// element rows; a seeded RNG places dozens of elements (buildings, lamps,
// people, signs, stars...) so every picture pair is dense and reproducible.
// Pure data + generation, no DOM: node-testable.
import { makeRng } from './rng.js';

export const W = 560, H = 420;

// recipe row: [type, count, yLo, yHi, sLo, sHi, colors[]]
export const SCENES = [
  { id: 'harbour', name: 'Lantern Harbour', cn: '灯塔港', sky: ['#1b2a52', '#3a5a8c'], ground: '#274b6d', groundY: 300, bg: 'sea', moon: true,
    rows: [['star', 26, 18, 130, 3, 6, ['#ffe9a8', '#ffffff']], ['house', 6, 205, 245, 34, 52, ['#c96f4a', '#d9a05b', '#8c5a7a', '#5b7fa6']], ['lamp', 5, 268, 292, 22, 30, ['#ffd166']], ['boat', 4, 322, 372, 30, 46, ['#e4572e', '#f2c14e', '#4ea5d9', '#7fb069']], ['person', 6, 282, 306, 16, 22, ['#ef476f', '#ffd166', '#06d6a0', '#cdb4db']], ['bird', 5, 60, 140, 10, 16, ['#dfe9f5']], ['sign', 3, 238, 262, 20, 26, ['#f4e1c1']], ['lantern', 6, 150, 190, 12, 18, ['#ff9f1c', '#ef476f', '#ffd166']]] },
  { id: 'nightmarket', name: 'Night Market', cn: '夜市', sky: ['#2b1b4d', '#6d2e5c'], ground: '#3d2b4f', groundY: 320, bg: 'stalls',
    rows: [['star', 18, 16, 100, 3, 5, ['#ffe9a8']], ['lantern', 10, 70, 150, 14, 22, ['#ff9f1c', '#ef476f', '#ffd166', '#06d6a0']], ['house', 5, 190, 230, 36, 50, ['#a44a6d', '#c96f4a', '#5b7fa6']], ['sign', 5, 215, 260, 20, 28, ['#ffe8b3', '#ffc8dd']], ['person', 9, 300, 356, 18, 26, ['#ef476f', '#ffd166', '#06d6a0', '#4ea5d9', '#cdb4db']], ['lamp', 4, 262, 292, 22, 30, ['#ffd166']], ['balloon', 4, 120, 190, 16, 24, ['#ef476f', '#4ea5d9', '#ffd166']], ['flower', 6, 368, 398, 10, 16, ['#ff8fab', '#ffd166']]] },
  { id: 'lighthouse', name: 'Twin Lighthouses', cn: '双生灯塔', sky: ['#16264a', '#476b9e'], ground: '#2e5e6b', groundY: 310, bg: 'sea', moon: true,
    rows: [['star', 30, 14, 150, 3, 6, ['#ffffff', '#ffe9a8']], ['tower', 2, 150, 175, 74, 88, ['#e8e3d9']], ['house', 4, 248, 278, 30, 42, ['#c96f4a', '#d9a05b', '#8c5a7a']], ['pine', 6, 252, 300, 24, 38, ['#2d6a4f', '#40916c']], ['boat', 3, 336, 380, 30, 42, ['#e4572e', '#f2c14e', '#4ea5d9']], ['lamp', 4, 292, 316, 20, 26, ['#ffd166']], ['bird', 6, 50, 130, 10, 15, ['#dfe9f5']], ['person', 4, 300, 326, 15, 20, ['#ef476f', '#ffd166', '#06d6a0']]] },
  { id: 'garden', name: 'Moon Garden', cn: '月下花园', sky: ['#274068', '#7a9e7e'], ground: '#3f6b4f', groundY: 290, bg: 'hills', moon: true,
    rows: [['star', 16, 16, 110, 3, 5, ['#ffe9a8']], ['tree', 6, 190, 250, 40, 58, ['#40916c', '#74c69d', '#2d6a4f']], ['flower', 14, 306, 396, 11, 19, ['#ff8fab', '#ffd166', '#cdb4db', '#ffffff', '#ef476f']], ['lamp', 4, 262, 296, 22, 30, ['#ffd166']], ['person', 4, 296, 330, 17, 23, ['#ef476f', '#4ea5d9', '#ffd166']], ['bird', 5, 60, 140, 10, 15, ['#ffffff']], ['shroom', 5, 330, 392, 12, 20, ['#e4572e', '#cdb4db']], ['balloon', 3, 90, 160, 16, 22, ['#ff8fab', '#ffd166']]] },
  { id: 'station', name: 'Old Station', cn: '老车站', sky: ['#3a4a7a', '#c97b5a'], ground: '#5a4a42', groundY: 320, bg: 'platform',
    rows: [['cloud', 6, 40, 110, 26, 40, ['#f2d5c4']], ['house', 4, 185, 225, 40, 54, ['#a44a3a', '#c98a5b', '#7a6a8c']], ['sign', 4, 205, 245, 22, 30, ['#ffe8b3']], ['train', 1, 292, 300, 120, 130, ['#b23a48']], ['lamp', 5, 240, 275, 24, 32, ['#ffd166']], ['person', 10, 322, 368, 18, 25, ['#ef476f', '#ffd166', '#06d6a0', '#4ea5d9']], ['tree', 4, 215, 260, 34, 48, ['#5a7d4f', '#74a06d']], ['bird', 7, 50, 120, 10, 15, ['#3a3a4a']], ['flower', 6, 376, 402, 10, 15, ['#ff8fab', '#ffd166']]] },
  { id: 'snowcabin', name: 'Snow Cabin', cn: '雪山小屋', sky: ['#7a9cc6', '#dbe9f5'], ground: '#eef4fa', groundY: 290, bg: 'mountains',
    rows: [['cloud', 5, 36, 100, 28, 42, ['#ffffff']], ['pine', 11, 200, 290, 34, 56, ['#2d5a4f', '#3d7a68']], ['house', 3, 238, 272, 40, 54, ['#8c5a3a', '#a44a3a']], ['snowman', 3, 316, 356, 24, 34, ['#ffffff']], ['lamp', 4, 292, 322, 20, 27, ['#ffd166']], ['person', 7, 322, 362, 17, 23, ['#e4572e', '#4ea5d9', '#ef476f']], ['bird', 4, 60, 130, 10, 14, ['#5a6a8c']], ['sign', 3, 290, 315, 20, 25, ['#f4e1c1']], ['star', 8, 20, 90, 3, 5, ['#ffffff']]] },
  { id: 'undersea', name: 'Coral Reef', cn: '海底珊瑚', sky: ['#0b3b5e', '#17708c'], ground: '#d9c08a', groundY: 356, bg: 'water',
    rows: [['fish', 12, 60, 300, 16, 30, ['#ff9f1c', '#ef476f', '#ffd166', '#06d6a0', '#4ea5d9']], ['coral', 8, 330, 392, 24, 42, ['#ff8fab', '#e4572e', '#cdb4db']], ['shell', 7, 368, 402, 11, 18, ['#ffc8dd', '#ffe8b3']], ['bubble', 14, 40, 330, 5, 11, ['#cfeef7']], ['turtle', 2, 150, 240, 34, 44, ['#40916c']], ['starfish', 5, 366, 400, 12, 18, ['#ff9f1c', '#ef476f']], ['boat', 1, 30, 40, 44, 50, ['#8c5a3a']], ['lamp', 3, 300, 340, 18, 24, ['#ffd166']]] },
  { id: 'library', name: 'Grand Library', cn: '大图书馆', sky: ['#4a3226', '#7a5638'], ground: '#5a4030', groundY: 340, bg: 'shelves',
    rows: [['book', 16, 90, 300, 20, 34, ['#b23a48', '#2a6f97', '#40916c', '#d9a05b', '#7a4a8c', '#e4572e']], ['lamp', 4, 250, 300, 26, 34, ['#ffd166']], ['person', 5, 322, 366, 19, 26, ['#ef476f', '#4ea5d9', '#ffd166']], ['sign', 3, 60, 90, 22, 28, ['#ffe8b3']], ['globe', 3, 286, 322, 24, 32, ['#4ea5d9']], ['cat', 3, 350, 386, 16, 22, ['#3a3a3a', '#d9a05b', '#ffffff']], ['plant', 4, 310, 350, 20, 28, ['#40916c']], ['clock', 2, 70, 110, 26, 34, ['#f4e1c1']]] },
  { id: 'fair', name: 'Harvest Fair', cn: '丰收集市', sky: ['#f2a65a', '#f7d08a'], ground: '#8a9a5b', groundY: 310, bg: 'hills',
    rows: [['cloud', 5, 36, 100, 28, 42, ['#ffffff']], ['wheel', 1, 130, 145, 95, 105, ['#b23a48']], ['tent', 4, 240, 282, 40, 54, ['#e4572e', '#f2c14e', '#4ea5d9', '#ef476f']], ['balloon', 6, 80, 190, 16, 25, ['#ef476f', '#ffd166', '#06d6a0', '#4ea5d9']], ['person', 9, 312, 366, 18, 25, ['#ef476f', '#ffd166', '#06d6a0', '#4ea5d9', '#cdb4db']], ['sign', 4, 262, 296, 20, 27, ['#ffe8b3']], ['lamp', 4, 282, 312, 20, 27, ['#ffd166']], ['flower', 8, 366, 400, 10, 16, ['#ff8fab', '#ffffff']]] },
  { id: 'observatory', name: 'Observatory Hill', cn: '天文台', sky: ['#101a3a', '#2b3a6b'], ground: '#2e4a3f', groundY: 310, bg: 'hills', moon: true,
    rows: [['star', 34, 14, 200, 3, 6, ['#ffffff', '#ffe9a8']], ['dome', 1, 215, 230, 80, 90, ['#cfd8e3']], ['scope', 3, 262, 300, 30, 42, ['#d9a05b', '#8c9bb5']], ['pine', 6, 258, 312, 30, 46, ['#1f4a3a', '#2d6a4f']], ['person', 5, 322, 360, 17, 23, ['#ef476f', '#ffd166', '#4ea5d9']], ['lamp', 4, 300, 330, 19, 25, ['#ffd166']], ['planet', 3, 60, 150, 18, 28, ['#e8b08a', '#cdb4db', '#8ac6d9']], ['sign', 2, 318, 342, 19, 24, ['#ffe8b3']]] },
  { id: 'farm', name: 'Sunny Farm', cn: '阳光农场', sky: ['#7ec8e3', '#d8f0f7'], ground: '#7fb069', groundY: 290, bg: 'fields',
    rows: [['cloud', 6, 34, 104, 28, 44, ['#ffffff']], ['barn', 2, 205, 238, 56, 68, ['#b23a48']], ['tree', 5, 205, 262, 40, 56, ['#40916c', '#74c69d']], ['cow', 4, 310, 356, 30, 42, ['#ffffff', '#d9a05b']], ['flower', 12, 330, 400, 10, 17, ['#ffd166', '#ff8fab', '#ffffff']], ['person', 4, 316, 356, 18, 24, ['#e4572e', '#4ea5d9', '#ffd166']], ['bird', 6, 50, 130, 10, 15, ['#3a5a7a']], ['sign', 3, 282, 310, 20, 26, ['#f4e1c1']]] },
  { id: 'rainstreet', name: 'Rainy Street', cn: '雨夜街道', sky: ['#2a3550', '#4a5a7a'], ground: '#3a4258', groundY: 320, bg: 'street',
    rows: [['house', 6, 170, 225, 42, 58, ['#5a6a8c', '#7a5a6d', '#4a7a8c', '#8c6a4a']], ['sign', 5, 215, 262, 20, 28, ['#7ef0d4', '#ffc8dd', '#ffe8b3']], ['lamp', 5, 252, 292, 24, 32, ['#ffd166']], ['umbrella', 7, 300, 356, 24, 34, ['#ef476f', '#ffd166', '#06d6a0', '#4ea5d9']], ['person', 7, 318, 368, 17, 23, ['#3a3a4a', '#5a4a6d']], ['cat', 3, 360, 392, 15, 20, ['#3a3a3a', '#d9a05b']], ['rain', 20, 30, 300, 8, 14, ['#a8c8e8']], ['puddle', 6, 372, 404, 22, 34, ['#6a8ab5']]] },
];

const LABELS = ['7', '12', '3', 'OPEN', '9', 'TEA', '5', '24', 'PIE', '8', '6', 'BOOKS', '10', '2', 'CAKE', '4'];
const PATTERNS = ['plain', 'stripes', 'dots', 'check'];

// Generate the element list for one scene+seed. Deterministic.
export function generateScene(scene, seed) {
  const rng = makeRng(`${scene.id}:${seed}`);
  const els = [];
  let id = 0;
  for (const [type, count, yLo, yHi, sLo, sHi, colors] of scene.rows) {
    for (let i = 0; i < count; i++) {
      const slot = (i + 0.5) / count;
      const x = Math.round(28 + slot * (W - 56) + rng.range(-26, 26));
      els.push({
        id: id++, t: type,
        x: Math.max(18, Math.min(W - 18, x)),
        y: Math.round(rng.range(yLo, yHi)),
        s: Math.round(rng.range(sLo, sHi)),
        c: rng.pick(colors),
        flip: rng.chance(0.5) ? -1 : 1,
        pat: rng.pick(PATTERNS),
        label: rng.pick(LABELS),
        rot: Math.round(rng.range(-8, 8)),
      });
    }
  }
  els.sort((a, b) => a.y - b.y); // painter's order
  return els;
}
