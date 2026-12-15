// Difference generation + scoring rules. Pure, node-testable.
// A diff mutates one element in the right-hand picture: colour, vanish,
// appear, resize, flip, pattern, label, or shift.
import { makeRng, clamp } from './rng.js';
import { W, H } from './scenes.js';

export const DIFF_TYPES = ['colour', 'vanish', 'appear', 'resize', 'flip', 'pattern', 'label', 'shift'];
export const ALT_COLOURS = ['#ef476f', '#ffd166', '#06d6a0', '#4ea5d9', '#ff9f1c', '#cdb4db', '#ffffff', '#e4572e'];
const LABEL_ALT = ['7', '12', '3', 'OPEN', '9', 'TEA', '5', '24', 'PIE', '8', '6', 'BOOKS', '10', '2', 'CAKE', '4'];
const PAT_ALT = ['plain', 'stripes', 'dots', 'check'];
// Types too small / ambient to hide a fair difference in.
const AMBIENT = new Set(['star', 'rain', 'bubble', 'puddle']);

export function eligible(el) { return !AMBIENT.has(el.t) && el.s >= 14; }

// Pick `count` well-spread diffs for a scene's elements.
export function generateDiffs(scene, elements, seed, count) {
  const rng = makeRng(`diffs:${scene.id}:${seed}:${count}`);
  const pool = rng.shuffle(elements.filter(eligible));
  const chosen = [];
  for (const el of pool) {
    if (chosen.length >= count) break;
    if (chosen.some((d) => Math.hypot(d.x - el.x, d.y - el.y) < 78)) continue;
    chosen.push(el);
  }
  // Relax spacing if the scene is crowded.
  for (const el of pool) {
    if (chosen.length >= count) break;
    if (chosen.includes(el)) continue;
    if (chosen.some((d) => Math.hypot(d.x - el.x, d.y - el.y) < 52)) continue;
    chosen.push(el);
  }
  const types = rng.shuffle(DIFF_TYPES.concat(DIFF_TYPES));
  return chosen.map((el, i) => {
    let type = types[i % types.length];
    if (type === 'label' && !['sign', 'book', 'clock', 'barn', 'house', 'tent'].includes(el.t)) type = 'colour';
    if (type === 'flip' && ['house', 'barn', 'dome', 'wheel', 'train', 'tower'].includes(el.t)) type = 'pattern';
    const d = { id: i, elId: el.id, type, x: el.x, y: el.y, r: Math.max(27, el.s * 0.85), found: false };
    if (type === 'colour') { do { d.alt = rng.pick(ALT_COLOURS); } while (d.alt === el.c); }
    if (type === 'resize') d.factor = rng.chance(0.5) ? 1.5 : 0.62;
    if (type === 'pattern') { do { d.alt = rng.pick(PAT_ALT); } while (d.alt === el.pat); }
    if (type === 'label') { do { d.alt = rng.pick(LABEL_ALT); } while (d.alt === el.label); }
    if (type === 'shift') { d.dx = (el.x > W / 2 ? -1 : 1) * rng.int(24, 34); d.x = el.x + d.dx / 2; }
    if (type === 'appear') {
      // Right picture gains a brand-new element near (not on) the anchor.
      const nx = clamp(el.x + (el.x > W / 2 ? -1 : 1) * rng.int(46, 64), 26, W - 26);
      const ny = clamp(el.y + rng.int(-16, 16), 30, H - 26);
      d.extra = { id: 10000 + i, t: el.t, x: nx, y: ny, s: el.s, c: rng.pick(ALT_COLOURS), flip: el.flip, pat: rng.pick(PAT_ALT), label: rng.pick(LABEL_ALT), rot: 0 };
      d.x = nx; d.y = ny; d.r = Math.max(27, el.s * 0.85);
    }
    return d;
  });
}

// Apply diffs to get the right-hand element list.
export function mutatedElements(elements, diffs) {
  const byId = new Map(diffs.map((d) => [d.elId, d]));
  const out = [];
  for (const el of elements) {
    const d = byId.get(el.id);
    if (!d) { out.push(el); continue; }
    if (d.type === 'vanish') continue;
    if (d.type === 'appear') { out.push(el); continue; }
    const m = { ...el };
    if (d.type === 'colour') m.c = d.alt;
    if (d.type === 'resize') m.s = Math.round(el.s * d.factor);
    if (d.type === 'flip') { m.flip = -el.flip; m.rot = -el.rot - 14; }
    if (d.type === 'pattern') m.pat = d.alt;
    if (d.type === 'label') m.label = d.alt;
    if (d.type === 'shift') m.x = el.x + d.dx;
    out.push(m);
  }
  for (const d of diffs) if (d.type === 'appear') out.push(d.extra);
  out.sort((a, b) => a.y - b.y);
  return out;
}

// Hit test: nearest unfound diff within its radius, else null.
export function hitDiff(diffs, x, y) {
  let best = null, bestDist = Infinity;
  for (const d of diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < bestDist) { best = d; bestDist = dist; }
  }
  return best;
}

export const DIFFICULTIES = {
  casual: { name: 'Casual', cn: '休闲', diffs: 7, seconds: 240, hints: 5, penalty: 5 },
  classic: { name: 'Classic', cn: '经典', diffs: 10, seconds: 180, hints: 3, penalty: 5 },
  expert: { name: 'Expert', cn: '专家', diffs: 10, seconds: 120, hints: 1, penalty: 10 },
};

// Score for one find given the current streak; mistake/hint costs.
export const findScore = (streak) => 100 + Math.min(streak, 9) * 15;
export const MISTAKE_SCORE = -50;
export const HINT_SCORE = -30;

// 1-3 stars from time left, mistakes and hints used.
export function starRating({ secondsLeft, secondsTotal, mistakes, hintsUsed }) {
  const frac = secondsTotal > 0 ? secondsLeft / secondsTotal : 0;
  if (frac >= 0.35 && mistakes <= 1 && hintsUsed === 0) return 3;
  if (frac >= 0.15 && mistakes <= 4) return 2;
  return 1;
}
