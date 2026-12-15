// Twin Lanterns 双生灯塔 — 120 differences across 12 procedurally drawn scenes.
// Two near-identical pictures side by side; click either twin to mark a
// difference. Timer, streaks, hints, zoom + magnifier, stars & unlocking,
// a daily seeded challenge and an endless mode.
import { SCENES, W, H, generateScene } from './scenes.js';
import { generateDiffs, mutatedElements, hitDiff, DIFFICULTIES, findScore, MISTAKE_SCORE, HINT_SCORE, starRating } from './diffs.js';
import { drawPicture } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { hashSeed, clamp } from './rng.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const ICONS = ['⚓', '🏮', '🗼', '🌸', '🚂', '❄️', '🐠', '📚', '🎡', '🔭', '🐄', '☔'];

let progress = { stars: {}, best: {}, daily: '' };
try { progress = { ...progress, ...JSON.parse(localStorage.getItem('twin-lanterns-v1') || '{}') }; } catch { /* fresh */ }
const save = () => { try { localStorage.setItem('twin-lanterns-v1', JSON.stringify(progress)); } catch { /* private mode */ } };

const G = {
  mode: 'map', // map | play | pause | help | result
  sceneIdx: 0, difficulty: 'classic', seed: 1, kind: 'scene', // scene | daily | endless
  elements: [], twin: [], diffs: [],
  timeLeft: 180, timeTotal: 180, score: 0, streak: 0, bestStreak: 0,
  mistakes: 0, hintsLeft: 3, hintsUsed: 0, clicks: 0,
  view: { scale: 1, ox: 0, oy: 0 }, lens: false,
  mouse: null, cross: { x: W / 2, y: H / 2, on: false },
  hintMark: null, mistakeMark: null, foundFx: [], endlessRound: 0, lastTickSec: -1,
};
const scene = () => SCENES[G.sceneIdx];
const remaining = () => G.diffs.filter((d) => !d.found).length;
const fmtTime = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

function startRound(sceneIdx, difficulty, seed, kind = 'scene', carryScore = 0) {
  const diff = DIFFICULTIES[difficulty];
  G.sceneIdx = sceneIdx; G.difficulty = difficulty; G.seed = seed; G.kind = kind;
  G.elements = generateScene(scene(), seed);
  G.diffs = generateDiffs(scene(), G.elements, seed, diff.diffs);
  G.twin = mutatedElements(G.elements, G.diffs);
  G.timeTotal = G.timeLeft = diff.seconds + (kind === 'endless' ? Math.min(60, G.endlessRound * 10) : 0);
  G.score = carryScore; G.streak = 0; G.bestStreak = 0; G.mistakes = 0; G.clicks = 0;
  G.hintsLeft = diff.hints; G.hintsUsed = 0;
  G.view = { scale: 1, ox: 0, oy: 0 }; G.hintMark = null; G.mistakeMark = null; G.foundFx = [];
  G.mode = 'play'; hideOverlay(); syncHud();
  msg(kind === 'daily' ? 'Daily challenge — same twin for everyone today!' :
      kind === 'endless' ? `Endless round ${G.endlessRound + 1} — clear it to keep going!` :
      `Find ${diff.diffs} differences in ${scene().name}. Click either picture!`);
}

function syncHud() {
  $('remainNum').textContent = remaining();
  $('timeVal').textContent = fmtTime(G.timeLeft);
  $('timeVal').className = G.timeLeft <= 20 && G.mode === 'play' ? 'low' : '';
  $('scoreVal').textContent = G.score;
  $('streakVal').textContent = '×' + G.streak;
  $('hintVal').textContent = G.hintsLeft;
  $('sceneLabel').textContent = `${ICONS[G.sceneIdx]} ${scene().name} ${scene().cn} · ${DIFFICULTIES[G.difficulty].name}` +
    (G.kind === 'daily' ? ' · Daily' : G.kind === 'endless' ? ` · Endless R${G.endlessRound + 1}` : '');
  $('btnZoom').textContent = `🔍 ${G.view.scale.toFixed(1).replace('.0', '')}×`;
  $('btnHint').disabled = G.hintsLeft <= 0 || G.mode !== 'play';
  $('checklist').innerHTML = G.diffs.map((d, i) =>
    `<div class="chip${d.found ? ' done' : ''}">${d.found ? '✓' : i + 1}</div>`).join('');
}
function msg(t) { $('stripMsg').textContent = t; }
let toastTimer = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.style.opacity = 0, 1100); }

function markAt(x, y) {
  if (G.mode !== 'play') return;
  G.clicks++;
  const d = hitDiff(G.diffs, x, y);
  if (d) {
    d.found = true; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
    const pts = findScore(G.streak - 1); G.score += pts;
    G.foundFx.push({ x: d.x, y: d.y, t0: performance.now() });
    if (G.hintMark && Math.hypot(G.hintMark.x - d.x, G.hintMark.y - d.y) < 90) G.hintMark = null;
    sfx.found(G.streak);
    toast(`✓ +${pts}${G.streak >= 3 ? `  streak ×${G.streak}!` : ''}`);
    msg(remaining() ? `${remaining()} still hiding…` : 'That was the last one!');
    if (!remaining()) return finish(true);
  } else {
    G.mistakes++; G.streak = 0; G.score = Math.max(0, G.score + MISTAKE_SCORE);
    const pen = DIFFICULTIES[G.difficulty].penalty;
    G.timeLeft = Math.max(0, G.timeLeft - pen);
    G.mistakeMark = { x, y, t0: performance.now() };
    sfx.mistake(); toast(`✗ −${pen}s`);
    msg(`Not a difference — ${pen} seconds gone. Streak reset.`);
    if (G.timeLeft <= 0) return finish(false);
  }
  syncHud();
}

function useHint() {
  if (G.mode !== 'play' || G.hintsLeft <= 0) return;
  const left = G.diffs.filter((d) => !d.found);
  if (!left.length) return;
  const d = left[Math.floor(Math.random() * left.length)];
  G.hintsLeft--; G.hintsUsed++; G.score = Math.max(0, G.score + HINT_SCORE);
  G.hintMark = { x: d.x, y: d.y, until: performance.now() + 2600 };
  sfx.hint(); msg('The lantern glow circles one hiding spot…'); syncHud();
}

function finish(won) {
  G.mode = 'result';
  const stars = won ? starRating({ secondsLeft: G.timeLeft, secondsTotal: G.timeTotal, mistakes: G.mistakes, hintsUsed: G.hintsUsed }) : 0;
  if (won) { G.score += Math.floor(G.timeLeft) * 5; sfx.win(); } else sfx.lose();
  if (won && G.kind === 'scene') {
    progress.stars[scene().id] = Math.max(progress.stars[scene().id] || 0, stars);
    progress.best[scene().id] = Math.max(progress.best[scene().id] || 0, G.score); save();
  }
  if (won && G.kind === 'daily') { progress.daily = new Date().toDateString(); save(); }
  const acc = G.clicks ? Math.round(100 * G.diffs.filter((d) => d.found).length / G.clicks) : 100;
  const nextIdx = G.sceneIdx + 1;
  showPanel(`
    <h2>${won ? '🎉 Twin solved!' : '🌫 The fog wins…'}</h2>
    <div class="sub">${scene().name} ${scene().cn} · ${DIFFICULTIES[G.difficulty].name}${G.kind === 'endless' ? ` · Endless round ${G.endlessRound + 1}` : ''}</div>
    <div class="resultStars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <div class="resultGrid">
      <div class="cell"><label>FOUND</label><b>${G.diffs.length - remaining()}/${G.diffs.length}</b></div>
      <div class="cell"><label>TIME LEFT</label><b>${fmtTime(G.timeLeft)}</b></div>
      <div class="cell"><label>ACCURACY</label><b>${acc}%</b></div>
      <div class="cell"><label>BEST STREAK</label><b>×${G.bestStreak}</b></div>
      <div class="cell"><label>SCORE</label><b>${G.score}</b></div>
    </div>
    <p>${won ? (stars === 3 ? 'Flawless lantern-keeper eyes!' : 'The twins match again — for now.') :
      `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden. The circles show the ones you found.`}</p>
    <div class="row">
      ${won && G.kind === 'endless' ? '<button class="big gold" id="pNext">Next round ▶</button>' : ''}
      ${won && G.kind === 'scene' && nextIdx < SCENES.length ? `<button class="big gold" id="pNext">Next: ${SCENES[nextIdx].name} ▶</button>` : ''}
      <button class="big" id="pRetry">↻ Play again</button>
      <button class="big" id="pMap">🗺 Scene map</button>
    </div>`);
  const next = $('pNext');
  if (next) next.onclick = () => {
    sfx.click();
    if (G.kind === 'endless') { G.endlessRound++; startRound(Math.floor(Math.random() * SCENES.length), G.difficulty, Math.floor(Math.random() * 1e9), 'endless', G.score); }
    else startRound(nextIdx, G.difficulty, Math.floor(Math.random() * 1e9));
  };
  $('pRetry').onclick = () => { sfx.click(); if (G.kind === 'endless') G.endlessRound = 0; startRound(G.sceneIdx, G.difficulty, G.kind === 'daily' ? G.seed : Math.floor(Math.random() * 1e9), G.kind); };
  $('pMap').onclick = () => { sfx.click(); showMap(); };
  syncHud();
}

// ---------- overlays ----------
function showPanel(html) { $('panel').innerHTML = html; $('overlay').classList.remove('hidden'); }
function hideOverlay() { $('overlay').classList.add('hidden'); }
const unlocked = (i) => i === 0 || (progress.stars[SCENES[i - 1].id] || 0) > 0;
const totalStars = () => SCENES.reduce((n, s) => n + (progress.stars[s.id] || 0), 0);

function showMap() {
  G.mode = 'map';
  const cards = SCENES.map((s, i) => {
    const un = unlocked(i), st = progress.stars[s.id] || 0;
    return `<div class="sceneCard${un ? '' : ' locked'}" data-i="${i}">
      <div class="ic">${un ? ICONS[i] : '🔒'}</div><div class="nm">${s.name}</div>
      <div class="cn">${s.cn} · 10 differences</div>
      <div class="stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div></div>`;
  }).join('');
  showPanel(`
    <h1>🏮 Twin Lanterns</h1>
    <div class="sub">双生灯塔 · 120 differences across 12 scenes · ★ ${totalStars()}/36</div>
    <p>Every harbour, market and reef below exists twice — almost. The twin picture hides
    colour swaps, vanished lanterns, flipped boats, changed signs and more. Click either picture to mark one.</p>
    <div class="row" id="diffRow">${Object.entries(DIFFICULTIES).map(([k, d]) =>
      `<button data-d="${k}" class="${G.difficulty === k ? 'sel' : ''}">${d.name} ${d.cn} · ${d.diffs} diffs · ${fmtTime(d.seconds)} · ${d.hints} hints</button>`).join('')}</div>
    <div class="mapGrid">${cards}</div>
    <div class="row">
      <button class="big gold" id="pDaily">📅 Daily challenge${progress.daily === new Date().toDateString() ? ' ✓' : ''}</button>
      <button class="big" id="pEndless">♾ Endless mode</button>
      <button class="big" id="pHelp">How to play</button>
    </div>`);
  $('diffRow').querySelectorAll('button').forEach((b) => b.onclick = () => { G.difficulty = b.dataset.d; sfx.click(); showMap(); });
  $('panel').querySelectorAll('.sceneCard').forEach((c) => c.onclick = () => {
    const i = +c.dataset.i; if (!unlocked(i)) { toast('🔒 Clear the previous scene first'); return; }
    sfx.click(); startRound(i, G.difficulty, Math.floor(Math.random() * 1e9));
  });
  $('pDaily').onclick = () => {
    sfx.click();
    const today = new Date(); const key = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    startRound(hashSeed(key) % SCENES.length, 'classic', hashSeed('daily:' + key), 'daily');
  };
  $('pEndless').onclick = () => { sfx.click(); G.endlessRound = 0; startRound(Math.floor(Math.random() * SCENES.length), G.difficulty, Math.floor(Math.random() * 1e9), 'endless'); };
  $('pHelp').onclick = () => { sfx.click(); showHelp(); };
}

function showHelp() {
  const back = G.mode;
  G.mode = 'help';
  showPanel(`
    <h2>How to play</h2>
    <p>Two near-identical pictures sit side by side. The right-hand twin hides differences:
    a colour changed, an object vanished or appeared, something resized, flipped, re-patterned,
    re-labelled, or shifted. Click <b>either</b> picture on a difference to ring it on both.</p>
    <p>Find them all before the clock runs out. Fast finds build a <b>streak</b> worth bonus points;
    a wrong click breaks the streak and burns seconds. Hints make a lantern glow circle one hiding spot.</p>
    <table class="keys">
      <tr><td>Mouse click</td><td>Mark a difference (either picture)</td></tr>
      <tr><td>Drag (zoomed)</td><td>Pan both pictures together</td></tr>
      <tr><td>Arrow keys + Space</td><td>Move the crosshair, mark with Space</td></tr>
      <tr><td>H / Z / L</td><td>Hint / zoom 1×→1.6×→2.2× / magnifier lens</td></tr>
      <tr><td>P / M / Esc</td><td>Pause / mute / back to map</td></tr>
    </table>
    <p>Clear a scene to unlock the next. Earn up to ★★★ per scene — 36 stars in all —
    plus a daily seeded twin and an endless run for the truly sharp-eyed.</p>
    <div class="row"><button class="big gold" id="pBack">Back</button></div>`);
  $('pBack').onclick = () => { sfx.click(); if (back === 'play' || back === 'pause') { G.mode = 'play'; hideOverlay(); } else showMap(); };
}

function showPause() {
  if (G.mode !== 'play') return;
  G.mode = 'pause';
  showPanel(`<h2>⏸ Paused</h2><div class="sub">${scene().name} · ${remaining()} left · ${fmtTime(G.timeLeft)}</div>
    <div class="row"><button class="big gold" id="pResume">Resume</button>
    <button class="big" id="pRestart">↻ Restart</button><button class="big" id="pMap2">🗺 Scene map</button></div>`);
  $('pResume').onclick = () => { G.mode = 'play'; hideOverlay(); };
  $('pRestart').onclick = () => startRound(G.sceneIdx, G.difficulty, Math.floor(Math.random() * 1e9), G.kind);
  $('pMap2').onclick = () => showMap();
}

// ---------- input ----------
function toPicture(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const cx = (ev.clientX - r.left) * (W / r.width), cy = (ev.clientY - r.top) * (H / r.height);
  return { x: (cx - G.view.ox) / G.view.scale, y: (cy - G.view.oy) / G.view.scale, cx, cy };
}
for (const id of ['picL', 'picR']) {
  const cv = $(id);
  let down = null;
  cv.addEventListener('pointerdown', (ev) => { down = { ...toPicture(cv, ev), ox: G.view.ox, oy: G.view.oy, moved: false }; });
  cv.addEventListener('pointermove', (ev) => {
    const p = toPicture(cv, ev);
    G.mouse = { side: id, x: p.x, y: p.y, cx: p.cx, cy: p.cy };
    if (down && G.view.scale > 1) {
      const dx = p.cx - down.cx, dy = p.cy - down.cy;
      if (Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.moved) {
        G.view.ox = clamp(down.ox + dx, W - W * G.view.scale, 0);
        G.view.oy = clamp(down.oy + dy, H - H * G.view.scale, 0);
      }
    }
  });
  cv.addEventListener('pointerup', (ev) => {
    if (down && !down.moved) { const p = toPicture(cv, ev); G.cross = { x: p.x, y: p.y, on: false }; markAt(p.x, p.y); }
    down = null;
  });
  cv.addEventListener('pointerleave', () => { if (G.mouse?.side === id) G.mouse = null; });
}
function cycleZoom() {
  const steps = [1, 1.6, 2.2];
  const i = steps.findIndex((s) => Math.abs(s - G.view.scale) < 0.01);
  G.view.scale = steps[(i + 1) % steps.length];
  G.view.ox = clamp(G.view.ox, W - W * G.view.scale, 0);
  G.view.oy = clamp(G.view.oy, H - H * G.view.scale, 0);
  if (G.view.scale === 1) { G.view.ox = 0; G.view.oy = 0; }
  sfx.click(); syncHud();
}
$('btnHint').onclick = useHint;
$('btnZoom').onclick = cycleZoom;
$('btnPause').onclick = () => (G.mode === 'play' ? showPause() : null);
$('btnMute').onclick = () => { setMuted(!isMuted()); $('btnMute').textContent = isMuted() ? '🔇' : '🔊'; };
$('btnHelp').onclick = () => showHelp();
$('btnHome').onclick = () => showMap();

addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'z') cycleZoom();
  else if (k === 'l') { G.lens = !G.lens; toast(G.lens ? '🔍 Magnifier on' : 'Magnifier off'); }
  else if (k === 'm') $('btnMute').click();
  else if (k === 'p') { if (G.mode === 'play') showPause(); else if (G.mode === 'pause') { G.mode = 'play'; hideOverlay(); } }
  else if (k === 'escape') showMap();
  else if (k.startsWith('arrow')) {
    ev.preventDefault(); G.cross.on = true;
    const step = ev.shiftKey ? 4 : 14;
    if (k === 'arrowleft') G.cross.x -= step;
    if (k === 'arrowright') G.cross.x += step;
    if (k === 'arrowup') G.cross.y -= step;
    if (k === 'arrowdown') G.cross.y += step;
    G.cross.x = clamp(G.cross.x, 0, W); G.cross.y = clamp(G.cross.y, 0, H);
  } else if (k === ' ' || k === 'enter') {
    ev.preventDefault(); if (G.cross.on) markAt(G.cross.x, G.cross.y);
  }
});

// ---------- drawing ----------
function drawMarkers(g, now) {
  g.save(); g.translate(G.view.ox, G.view.oy); g.scale(G.view.scale, G.view.scale);
  for (const d of G.diffs) {
    if (!d.found) continue;
    g.strokeStyle = '#06d6a0'; g.lineWidth = 3.4 / G.view.scale + 1.2;
    g.beginPath(); g.arc(d.x, d.y, d.r * 0.82, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4;
    g.beginPath(); g.arc(d.x, d.y, d.r * 0.82 + 3, 0, 7); g.stroke();
    g.fillStyle = '#06d6a0'; g.beginPath(); g.arc(d.x + d.r * 0.58, d.y - d.r * 0.58, 10, 0, 7); g.fill();
    g.fillStyle = '#06382a'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('✓', d.x + d.r * 0.58, d.y - d.r * 0.57); g.textBaseline = 'alphabetic';
  }
  if (G.hintMark && now < G.hintMark.until) {
    const pulse = 62 + Math.sin(now / 160) * 9;
    g.strokeStyle = 'rgba(255,209,102,.95)'; g.lineWidth = 4; g.setLineDash([12, 8]);
    g.beginPath(); g.arc(G.hintMark.x, G.hintMark.y, pulse, 0, 7); g.stroke(); g.setLineDash([]);
  }
  if (G.mistakeMark && now - G.mistakeMark.t0 < 650) {
    const { x, y } = G.mistakeMark;
    g.strokeStyle = '#ff5a5a'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y + 13); g.moveTo(x + 13, y - 13); g.lineTo(x - 13, y + 13); g.stroke();
  }
  G.foundFx = G.foundFx.filter((f) => now - f.t0 < 550);
  for (const f of G.foundFx) {
    const p = (now - f.t0) / 550;
    g.strokeStyle = `rgba(255,209,102,${1 - p})`; g.lineWidth = 4;
    g.beginPath(); g.arc(f.x, f.y, 16 + p * 46, 0, 7); g.stroke();
  }
  if (G.cross.on && G.mode === 'play') {
    g.strokeStyle = '#ffd166'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(G.cross.x, G.cross.y, 17, 0, 7); g.stroke();
    g.beginPath();
    g.moveTo(G.cross.x - 26, G.cross.y); g.lineTo(G.cross.x - 8, G.cross.y);
    g.moveTo(G.cross.x + 8, G.cross.y); g.lineTo(G.cross.x + 26, G.cross.y);
    g.moveTo(G.cross.x, G.cross.y - 26); g.lineTo(G.cross.x, G.cross.y - 8);
    g.moveTo(G.cross.x, G.cross.y + 8); g.lineTo(G.cross.x, G.cross.y + 26); g.stroke();
  }
  g.restore();
}

function drawLens(g, elements, side, now) {
  if (!G.lens || !G.mouse || G.mouse.side !== side || G.mode !== 'play') return;
  const { cx, cy } = G.mouse, R = 92, zoom = 2.1;
  g.save();
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  g.translate(cx, cy); g.scale(zoom, zoom); g.translate(-cx, -cy);
  drawPicture(g, scene(), elements, now, G.view);
  drawMarkers(g, now);
  g.restore();
  g.strokeStyle = '#ffd166'; g.lineWidth = 4;
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  g.strokeStyle = '#8c5a2a'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx + R * 0.72, cy + R * 0.72); g.lineTo(cx + R * 1.12, cy + R * 1.12); g.stroke();
}

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (G.mode === 'play' && !SHOT) {
    G.timeLeft -= dt;
    const sec = Math.ceil(G.timeLeft);
    if (sec !== G.lastTickSec) { G.lastTickSec = sec; if (sec <= 5 && sec > 0) sfx.tick(); syncHud(); }
    if (G.timeLeft <= 0) { G.timeLeft = 0; finish(false); }
  }
  for (const [id, els] of [['picL', G.elements], ['picR', G.twin]]) {
    const g = $(id).getContext('2d');
    g.clearRect(0, 0, W, H);
    drawPicture(g, scene(), els, now, G.view);
    drawMarkers(g, now);
    drawLens(g, els, id, now);
  }
  requestAnimationFrame(frame);
}

// ---------- screenshot presets (real game states) ----------
function preset() {
  if (SHOT === '1') { // harbour, 5 found, 5 still hiding, hint glowing
    startRound(0, 'classic', 20261215);
    G.diffs.slice(0, 5).forEach((d) => d.found = true);
    G.timeLeft = 127; G.score = 760; G.streak = 5; G.bestStreak = 5; G.hintsLeft = 2; G.hintsUsed = 1; G.clicks = 6;
    const next = G.diffs.slice(5).sort((a, b) => Math.hypot(a.x - 280, a.y - 210) - Math.hypot(b.x - 280, b.y - 210))[0];
    G.hintMark = { x: next.x, y: next.y, until: performance.now() + 1e9 };
    msg('5 still hiding… the lantern glow circles one spot. Click either picture!');
    syncHud();
  } else if (SHOT === '2') { // coral reef expert, magnifier lens on
    startRound(6, 'expert', 777);
    G.diffs.slice(0, 3).forEach((d) => d.found = true);
    G.timeLeft = 84; G.score = 390; G.streak = 3; G.bestStreak = 3; G.hintsLeft = 1; G.clicks = 4;
    G.lens = true;
    const d = G.diffs.slice(3).sort((a, b) => Math.hypot(a.x - 280, a.y - 200) - Math.hypot(b.x - 280, b.y - 200))[0];
    G.mouse = { side: 'picR', x: d.x, y: d.y, cx: d.x, cy: d.y };
    msg('Expert reef — magnifier on (L). 7 differences still hiding!');
    syncHud();
  } else if (SHOT === '3') { // scene map with progress
    progress.stars = { harbour: 3, nightmarket: 3, lighthouse: 2, garden: 3, station: 2, snowcabin: 1, undersea: 2 };
    startRound(3, 'classic', 4242);
    G.diffs.slice(0, 4).forEach((d) => d.found = true);
    G.timeLeft = 141; G.score = 610; G.streak = 4; G.hintsLeft = 3;
    showMap(); syncHud();
  } else if (SHOT === '4') { // solved observatory, result panel
    startRound(9, 'classic', 31337);
    G.diffs.forEach((d) => d.found = true);
    G.timeLeft = 74; G.score = 1450; G.streak = 10; G.bestStreak = 10; G.mistakes = 1; G.clicks = 11; G.hintsLeft = 3;
    finish(true);
  }
}

if (params.get('test') === '1') {
  import('./selftest.js').then((m) => m.runSelfTest());
} else if (SHOT) {
  preset();
} else {
  startRound(0, 'classic', Math.floor(Math.random() * 1e9));
  showMap();
}
requestAnimationFrame(frame);
