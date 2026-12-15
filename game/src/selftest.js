// Logic self-test: runs in the browser with ?test=1 and in Node directly
// (node game/src/selftest.js). Covers scene/diff generation for all 12
// scenes, hit-testing, scoring, stars and seed determinism.
import { SCENES, generateScene, W, H } from './scenes.js';
import { generateDiffs, mutatedElements, hitDiff, DIFFICULTIES, findScore, starRating } from './diffs.js';

export function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push({ name, ok: !!ok });

  check('12 scenes defined', SCENES.length === 12);
  for (const sc of SCENES) {
    const els = generateScene(sc, 42);
    check(`${sc.id}: dense scene (${els.length} elements)`, els.length >= 40);
    const diffs = generateDiffs(sc, els, 42, 10);
    check(`${sc.id}: exactly 10 diffs`, diffs.length === 10);
    check(`${sc.id}: diffs inside picture`, diffs.every((d) => d.x > 0 && d.x < W && d.y > 0 && d.y < H));
    const twin = mutatedElements(els, diffs);
    const vanish = diffs.filter((d) => d.type === 'vanish').length;
    const appear = diffs.filter((d) => d.type === 'appear').length;
    check(`${sc.id}: twin element count`, twin.length === els.length - vanish + appear);
    check(`${sc.id}: every diff hittable`, diffs.every((d) => hitDiff(diffs, d.x, d.y) === d));
  }
  // Determinism: same seed, same picture and diffs; different seed differs.
  const a = generateScene(SCENES[0], 7), b = generateScene(SCENES[0], 7), c = generateScene(SCENES[0], 8);
  check('seed determinism (scene)', JSON.stringify(a) === JSON.stringify(b));
  check('seed variety (scene)', JSON.stringify(a) !== JSON.stringify(c));
  const da = generateDiffs(SCENES[0], a, 7, 10), db = generateDiffs(SCENES[0], b, 7, 10);
  check('seed determinism (diffs)', JSON.stringify(da) === JSON.stringify(db));
  // Daily-style string seeds are stable too.
  check('daily seed stable', JSON.stringify(generateScene(SCENES[3], 'daily:2026-12-15')) ===
    JSON.stringify(generateScene(SCENES[3], 'daily:2026-12-15')));
  // Difficulties.
  for (const [k, d] of Object.entries(DIFFICULTIES)) {
    const diffs = generateDiffs(SCENES[1], generateScene(SCENES[1], 3), 3, d.diffs);
    check(`${k}: ${d.diffs} diffs generated`, diffs.length === d.diffs);
  }
  // Hit test misses far away and ignores found diffs.
  const els = generateScene(SCENES[2], 5), diffs = generateDiffs(SCENES[2], els, 5, 10);
  check('far click misses', hitDiff(diffs, -100, -100) === null);
  diffs[0].found = true;
  check('found diff not re-hittable', hitDiff(diffs, diffs[0].x, diffs[0].y) !== diffs[0]);
  // Scoring + stars.
  check('streak scoring grows', findScore(0) === 100 && findScore(4) === 160 && findScore(99) === 235);
  check('3 stars: fast & clean', starRating({ secondsLeft: 90, secondsTotal: 180, mistakes: 0, hintsUsed: 0 }) === 3);
  check('2 stars: mid', starRating({ secondsLeft: 40, secondsTotal: 180, mistakes: 2, hintsUsed: 1 }) === 2);
  check('1 star: scrape through', starRating({ secondsLeft: 3, secondsTotal: 180, mistakes: 9, hintsUsed: 3 }) === 1);
  // Diff type variety across seeds.
  const types = new Set();
  for (let s = 0; s < 30; s++) for (const d of generateDiffs(SCENES[s % 12], generateScene(SCENES[s % 12], s), s, 10)) types.add(d.type);
  check(`diff type variety (${[...types].join(',')})`, types.size >= 7);

  const passed = results.filter((r) => r.ok).length;
  const line = `SELFTEST ${passed}/${results.length} ${passed === results.length ? 'PASS' : 'FAIL'}`;
  for (const r of results) if (!r.ok) console.log('FAIL:', r.name);
  console.log(line);
  if (typeof document !== 'undefined') {
    document.body.innerHTML = `<pre style="color:#0f0;background:#111;padding:24px;font-size:18px">${line}\n` +
      results.map((r) => `${r.ok ? '✓' : '✗'} ${r.name}`).join('\n') + '</pre>';
  }
  return passed === results.length;
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('selftest.js')) {
  process.exit(runSelfTest() ? 0 : 1);
}
