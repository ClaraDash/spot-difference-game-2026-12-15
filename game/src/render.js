// Canvas rendering: scene backgrounds + ~30 element painters, all code-drawn.
import { W, H } from './scenes.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function circ(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function tri(g, x1, y1, x2, y2, x3, y3, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fill(); }
function pattern(g, el, x, y, w, h) {
  if (el.pat === 'plain') return;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = 'rgba(255,255,255,.45)';
  if (el.pat === 'stripes') for (let i = -2; i < 6; i++) g.fillRect(x + i * w / 3, y, w / 7, h);
  if (el.pat === 'dots') for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + (i + .5) * w / 4, y + (j + .5) * h / 3, Math.max(1.6, w / 16), 0, 7); g.fill(); }
  if (el.pat === 'check') for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(x + i * w / 4, y + j * h / 3, w / 4, h / 3);
  g.restore();
}

export function drawBackground(g, scene, t) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, scene.sky[0]); grad.addColorStop(1, scene.sky[1]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  if (scene.moon) { circ(g, W - 66, 56, 24, '#f7ead0'); circ(g, W - 76, 48, 20, scene.sky[0]); }
  if (scene.bg === 'mountains') { tri(g, -20, 300, 130, 120, 280, 300, '#9db8d6'); tri(g, 180, 300, 360, 90, 540, 300, '#87a8cc'); tri(g, 330, 128, 360, 90, 392, 128, '#ffffff'); tri(g, 104, 152, 130, 120, 158, 152, '#ffffff'); }
  if (scene.bg === 'hills') { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(120, scene.groundY + 26, 260, 70, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(470, scene.groundY + 30, 280, 80, 0, 0, 7); g.fill(); }
  if (scene.bg === 'shelves') { g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 70; y < 340; y += 68) g.fillRect(14, y, W - 28, 8); for (let x = 14; x < W; x += 132) g.fillRect(x, 40, 8, 300); }
  if (scene.bg === 'water') { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); for (let x = 0; x <= W; x += 14) g.lineTo(x, 40 + i * 46 + Math.sin(x / 34 + t / 900 + i) * 4); g.stroke(); } }
  if (['sea', 'stalls', 'platform', 'street'].includes(scene.bg)) {
    // distant skyline with lit windows (same in both twins — pure backdrop)
    let sx = -6;
    const heights = [86, 118, 70, 104, 92, 126, 76, 110, 88, 100];
    for (let i = 0; sx < W; i++) {
      const bw = 52 + (i * 37) % 30, bh = heights[i % heights.length];
      g.fillStyle = 'rgba(14,20,40,.42)'; g.fillRect(sx, scene.groundY - bh, bw, bh);
      g.fillStyle = 'rgba(255,220,150,.75)';
      for (let wy = scene.groundY - bh + 12; wy < scene.groundY - 14; wy += 18)
        for (let wx = sx + 8; wx < sx + bw - 8; wx += 16)
          if ((wx * 7 + wy * 13) % 5 < 2) g.fillRect(wx, wy, 6, 8);
      sx += bw + 5;
    }
    // festoon string lights
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.6;
    for (const [y0, sag] of [[118, 34], [152, 40]]) {
      g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0 - 8); g.stroke();
      for (let i = 1; i < 16; i++) {
        const u = i / 16, bx = u * W, by = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (y0 + sag * 2) + u * u * (y0 - 8);
        circ(g, bx, by + 5, 3.4, ['#ffd166', '#ff9f1c', '#ef476f', '#7ef0d4'][i % 4]);
      }
    }
  }
  // ground
  g.fillStyle = scene.ground; g.fillRect(0, scene.groundY, W, H - scene.groundY);
  if (scene.bg === 'sea') { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, scene.groundY + 18 + i * 22 + Math.sin(x / 30 + t / 700 + i * 2) * 3); g.stroke(); } }
  if (scene.bg === 'fields') { g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 5; for (let i = -3; i < 9; i++) { g.beginPath(); g.moveTo(i * 80, H); g.lineTo(280 + (i - 3) * 36, scene.groundY); g.stroke(); } }
  if (scene.bg === 'street' || scene.bg === 'platform') { g.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 10; x < W; x += 64) g.fillRect(x, scene.groundY + 44, 36, 5); }
  if (scene.bg === 'stalls') { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, scene.groundY - 8, W, 8); }
  if (scene.bg === 'sea') { g.fillStyle = '#6b4a2f'; g.fillRect(0, scene.groundY - 12, W, 12); g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 6; x < W; x += 34) g.fillRect(x, scene.groundY - 12, 3, 12); }
}

const PAINTERS = {
  star(g, e) { g.fillStyle = e.c; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? e.s * .45 : e.s, a = i * Math.PI / 5 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
  cloud(g, e) { g.fillStyle = e.c; for (const [dx, dy, r] of [[-0.7, .1, .55], [0, -.15, .75], [.7, .1, .55], [0, .18, .7]]) { g.beginPath(); g.arc(dx * e.s, dy * e.s, r * e.s * .62, 0, 7); g.fill(); } },
  house(g, e) { const w = e.s * 1.5, h = e.s * 1.15; g.fillStyle = e.c; g.fillRect(-w / 2, -h / 2, w, h); pattern(g, e, -w / 2, -h / 2, w, h); tri(g, -w / 2 - 5, -h / 2, w / 2 + 5, -h / 2, 0, -h / 2 - e.s * .62, '#5a3a3a'); g.fillStyle = '#ffe9a8'; g.fillRect(-w / 4 - 5, -h / 5, 10, 12); g.fillRect(w / 4 - 5, -h / 5, 10, 12); g.fillStyle = '#4a2f28'; g.fillRect(-6, h / 2 - 20, 12, 20); g.fillStyle = '#fff'; g.save(); g.scale(e.flip, 1); g.font = `bold ${Math.max(9, e.s * .3)}px sans-serif`; g.textAlign = 'center'; g.fillText(e.label, 0, -h / 2 - 4); g.restore(); },
  barn(g, e) { const w = e.s * 1.6, h = e.s * 1.1; g.fillStyle = e.c; g.fillRect(-w / 2, -h / 2, w, h); tri(g, -w / 2 - 6, -h / 2, w / 2 + 6, -h / 2, 0, -h / 2 - e.s * .7, '#6d2b33'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(-13, -4, 26, h / 2 + 4); g.beginPath(); g.moveTo(-13, -4); g.lineTo(13, h / 2); g.moveTo(13, -4); g.lineTo(-13, h / 2); g.stroke(); g.fillStyle = '#fff'; g.save(); g.scale(e.flip, 1); g.font = `bold ${e.s * .34}px sans-serif`; g.textAlign = 'center'; g.fillText(e.label, 0, -h / 4); g.restore(); },
  tower(g, e) { const w = e.s * .52, h = e.s * 1.9; for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#c0392b' : e.c; const ww = w * (1 - i * .07); g.fillRect(-ww / 2, h / 2 - (i + 1) * h / 5, ww, h / 5); } g.fillStyle = '#33404f'; g.fillRect(-w * .42, -h / 2 - 14, w * .84, 15); circ(g, 0, -h / 2 - 7, 6, '#ffd166'); tri(g, -w * .5, -h / 2 - 14, w * .5, -h / 2 - 14, 0, -h / 2 - 30, '#c0392b'); const gr = g.createLinearGradient(0, 0, e.flip * 190, 0); gr.addColorStop(0, 'rgba(255,220,130,.5)'); gr.addColorStop(1, 'rgba(255,220,130,0)'); g.fillStyle = gr; tri(g, 0, -h / 2 - 7, e.flip * 200, -h / 2 + 26, e.flip * 200, -h / 2 - 42, gr); },
  dome(g, e) { g.fillStyle = '#8a97a8'; g.fillRect(-e.s, 0, e.s * 2, e.s * .85); g.fillStyle = e.c; g.beginPath(); g.arc(0, 2, e.s, Math.PI, 0); g.fill(); pattern(g, e, -e.s, -e.s, e.s * 2, e.s); g.save(); g.rotate(-.6); g.fillStyle = '#33404f'; g.fillRect(0, -9, e.s * 1.25, 18); g.restore(); g.fillStyle = '#ffe9a8'; for (let i = -2; i <= 2; i++) g.fillRect(i * e.s * .36 - 5, e.s * .3, 10, 13); },
  lamp(g, e) { g.strokeStyle = '#2c3440'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, e.s); g.lineTo(0, -e.s * .7); g.stroke(); const gr = g.createRadialGradient(0, -e.s * .85, 2, 0, -e.s * .85, e.s * 1.15); gr.addColorStop(0, 'rgba(255,209,102,.85)'); gr.addColorStop(1, 'rgba(255,209,102,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, -e.s * .85, e.s * 1.15, 0, 7); g.fill(); circ(g, 0, -e.s * .85, e.s * .3, e.c); },
  tree(g, e) { g.fillStyle = '#6b4a2f'; g.fillRect(-4, 0, 8, e.s * .8); for (const [dx, dy, r] of [[0, -.55, .72], [-.5, -.2, .52], [.5, -.2, .52]]) circ(g, dx * e.s, dy * e.s, r * e.s, e.c); pattern(g, e, -e.s * .8, -e.s * 1.25, e.s * 1.6, e.s * 1.1); circ(g, -e.s * .3, -e.s * .5, 3.4, '#ef476f'); circ(g, e.s * .35, -e.s * .75, 3.4, '#ef476f'); circ(g, e.s * .1, -e.s * .25, 3.4, '#ffd166'); },
  pine(g, e) { g.fillStyle = '#5a4030'; g.fillRect(-3.5, e.s * .4, 7, e.s * .5); for (let i = 0; i < 3; i++) tri(g, -e.s * (.72 - i * .17), e.s * (.5 - i * .48), e.s * (.72 - i * .17), e.s * (.5 - i * .48), 0, e.s * (-.35 - i * .48), e.c); circ(g, 0, -e.s * 1.32, 3, '#ffd166'); },
  person(g, e) { circ(g, 0, -e.s * .78, e.s * .34, '#f2c9a0'); g.fillStyle = e.c; rr(g, -e.s * .36, -e.s * .45, e.s * .72, e.s * .85, 6); g.fill(); pattern(g, e, -e.s * .36, -e.s * .45, e.s * .72, e.s * .85); g.strokeStyle = '#33384a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-3, e.s * .4); g.lineTo(-e.s * .3, e.s); g.moveTo(3, e.s * .4); g.lineTo(e.s * .3, e.s); g.stroke(); g.fillStyle = '#33384a'; g.fillRect(-e.s * .4, -e.s * 1.12, e.s * .8, 5); },
  sign(g, e) { g.fillStyle = '#5a4030'; g.fillRect(-2.5, 0, 5, e.s); g.fillStyle = e.c; rr(g, -e.s * .95, -e.s * .95, e.s * 1.9, e.s * .95, 5); g.fill(); pattern(g, e, -e.s * .95, -e.s * .95, e.s * 1.9, e.s * .95); g.fillStyle = '#4a2f28'; g.save(); g.scale(e.flip, 1); g.font = `bold ${Math.max(9, e.s * .52)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.label, 0, -e.s * .46); g.restore(); g.textBaseline = 'alphabetic'; },
  boat(g, e) { tri(g, -e.s, 0, e.s, 0, e.s * .68, e.s * .52, e.c); tri(g, -e.s, 0, -e.s * .68, e.s * .52, e.s * .68, e.s * .52, e.c); g.strokeStyle = '#5a4030'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -e.s * 1.25); g.stroke(); tri(g, 3, -e.s * 1.2, 3, -4, e.s * .78, -4, '#ffffff'); tri(g, -3, -e.s * 1.05, -3, -4, -e.s * .6, -4, '#ffe8b3'); pattern(g, e, -e.s * .8, -2, e.s * 1.6, e.s * .5); },
  train(g, e) { const w = e.s * 3.4, h = e.s * .62; g.fillStyle = e.c; rr(g, -w / 2, -h, w, h, 10); g.fill(); pattern(g, e, -w / 2, -h, w, h); g.fillStyle = '#ffe9a8'; for (let i = 0; i < 7; i++) g.fillRect(-w / 2 + 16 + i * (w - 40) / 7, -h + 12, 26, 20); g.fillStyle = '#2c3440'; for (let i = 0; i < 6; i++) circ(g, -w / 2 + 30 + i * (w - 60) / 5, 4, 11, '#2c3440'); g.fillStyle = '#fff'; g.save(); g.scale(e.flip, 1); g.font = `bold ${e.s * .3}px sans-serif`; g.textAlign = 'center'; g.fillText(e.label, 0, -h - 8); g.restore(); },
  tent(g, e) { tri(g, -e.s, e.s * .7, e.s, e.s * .7, 0, -e.s * .85, e.c); pattern(g, e, -e.s, -e.s * .85, e.s * 2, e.s * 1.55); tri(g, -e.s * .34, e.s * .7, e.s * .34, e.s * .7, 0, -e.s * .1, '#4a2f28'); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -e.s * .85); g.lineTo(0, -e.s * 1.25); g.stroke(); tri(g, 0, -e.s * 1.25, e.s * .5, -e.s * 1.1, 0, -e.s * .95, '#ffd166'); },
  wheel(g, e) { g.strokeStyle = e.c; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, e.s, 0, 7); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * e.s, Math.sin(a) * e.s); g.stroke(); circ(g, Math.cos(a) * e.s, Math.sin(a) * e.s, 9, ['#ffd166', '#06d6a0', '#4ea5d9', '#ef476f'][i % 4]); } circ(g, 0, 0, 8, '#ffd166'); g.strokeStyle = '#5a4a42'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(-e.s * .6, e.s * 1.45); g.moveTo(0, 0); g.lineTo(e.s * .6, e.s * 1.45); g.stroke(); },
  lantern(g, e) { g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -e.s * 1.7); g.lineTo(0, -e.s * .8); g.stroke(); const gr = g.createRadialGradient(0, 0, 2, 0, 0, e.s * 1.5); gr.addColorStop(0, 'rgba(255,200,110,.55)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, e.s * 1.5, 0, 7); g.fill(); g.fillStyle = e.c; g.beginPath(); g.ellipse(0, 0, e.s * .72, e.s * .88, 0, 0, 7); g.fill(); pattern(g, e, -e.s * .72, -e.s * .88, e.s * 1.44, e.s * 1.76); g.fillStyle = '#8c5a2a'; g.fillRect(-e.s * .3, -e.s * .98, e.s * .6, 5); g.fillRect(-e.s * .3, e.s * .88, e.s * .6, 5); },
  balloon(g, e) { g.fillStyle = e.c; g.beginPath(); g.ellipse(0, -e.s * .4, e.s * .72, e.s * .88, 0, 0, 7); g.fill(); pattern(g, e, -e.s * .72, -e.s * 1.28, e.s * 1.44, e.s * 1.76); g.strokeStyle = 'rgba(60,50,40,.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, e.s * .5); g.quadraticCurveTo(e.s * .3, e.s, 0, e.s * 1.5); g.stroke(); },
  bird(g, e) { g.strokeStyle = e.c; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(-e.s * .5, 0, e.s * .55, Math.PI * 1.15, Math.PI * 1.95); g.stroke(); g.beginPath(); g.arc(e.s * .5, 0, e.s * .55, Math.PI * 1.05, Math.PI * 1.85); g.stroke(); },
  flower(g, e) { g.strokeStyle = '#2d6a4f'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, e.s); g.lineTo(0, 0); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; circ(g, Math.cos(a) * e.s * .5, -e.s * .25 + Math.sin(a) * e.s * .5, e.s * .42, e.c); } circ(g, 0, -e.s * .25, e.s * .34, '#ffd166'); },
  shroom(g, e) { g.fillStyle = '#f4e1c1'; g.fillRect(-e.s * .28, 0, e.s * .56, e.s * .8); g.fillStyle = e.c; g.beginPath(); g.arc(0, 2, e.s * .85, Math.PI, 0); g.fill(); circ(g, -e.s * .4, -e.s * .4, 3.2, '#fff'); circ(g, e.s * .3, -e.s * .62, 2.6, '#fff'); circ(g, e.s * .55, -e.s * .2, 2.2, '#fff'); },
  snowman(g, e) { circ(g, 0, e.s * .45, e.s * .72, e.c); circ(g, 0, -e.s * .55, e.s * .48, e.c); circ(g, -e.s * .16, -e.s * .66, 2.6, '#222'); circ(g, e.s * .16, -e.s * .66, 2.6, '#222'); tri(g, 0, -e.s * .52, e.s * .55, -e.s * .44, 0, -e.s * .38, '#ff9f1c'); g.fillStyle = '#c0392b'; g.fillRect(-e.s * .42, -e.s * .22, e.s * .84, 7); circ(g, 0, e.s * .3, 3, '#222'); circ(g, 0, e.s * .58, 3, '#222'); },
  fish(g, e) { g.fillStyle = e.c; g.beginPath(); g.ellipse(0, 0, e.s, e.s * .55, 0, 0, 7); g.fill(); pattern(g, e, -e.s, -e.s * .55, e.s * 2, e.s * 1.1); tri(g, -e.s * .85, 0, -e.s * 1.45, -e.s * .6, -e.s * 1.45, e.s * .6, e.c); circ(g, e.s * .55, -e.s * .12, 3.4, '#fff'); circ(g, e.s * .58, -e.s * .12, 1.8, '#222'); },
  coral(g, e) { g.strokeStyle = e.c; g.lineWidth = 7; g.lineCap = 'round'; for (const [dx, h, lean] of [[-0.5, .8, -14], [0, 1.15, 0], [.5, .9, 14], [.25, .6, 20]]) { g.beginPath(); g.moveTo(dx * e.s, e.s * .6); g.quadraticCurveTo(dx * e.s + lean * .4, e.s * .6 - h * e.s * .6, dx * e.s + lean, e.s * .6 - h * e.s); g.stroke(); circ(g, dx * e.s + lean, e.s * .6 - h * e.s, 5, e.c); } },
  shell(g, e) { g.fillStyle = e.c; g.beginPath(); g.arc(0, e.s * .3, e.s * .8, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(160,90,110,.6)'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, e.s * .3); g.lineTo(i * e.s * .36, -e.s * .42); g.stroke(); } },
  bubble(g, e) { g.strokeStyle = e.c; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, e.s, 0, 7); g.stroke(); circ(g, -e.s * .35, -e.s * .35, e.s * .22, 'rgba(255,255,255,.8)'); },
  turtle(g, e) { g.fillStyle = e.c; g.beginPath(); g.ellipse(0, 0, e.s, e.s * .62, 0, 0, 7); g.fill(); pattern(g, e, -e.s, -e.s * .62, e.s * 2, e.s * 1.24); circ(g, e.s * 1.12, -e.s * .1, e.s * .34, '#74c69d'); circ(g, e.s * 1.2, -e.s * .2, 2.4, '#222'); for (const [dx, dy] of [[-.6, .55], [.6, .55], [-.6, -.55], [.6, -.55]]) { g.fillStyle = '#74c69d'; g.beginPath(); g.ellipse(dx * e.s, dy * e.s, e.s * .34, e.s * .18, dx * dy > 0 ? .6 : -.6, 0, 7); g.fill(); } },
  starfish(g, e) { PAINTERS.star(g, e); circ(g, 0, 0, 2.6, '#fff'); },
  book(g, e) { const w = e.s * .72, h = e.s * 1.5; g.fillStyle = e.c; rr(g, -w / 2, -h / 2, w, h, 3); g.fill(); pattern(g, e, -w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-w / 2 + 3, -h / 2 + 6, w - 6, 4); g.fillRect(-w / 2 + 3, h / 2 - 10, w - 6, 4); g.fillStyle = '#fff'; g.save(); g.rotate(-Math.PI / 2); g.font = `bold ${Math.max(8, e.s * .42)}px sans-serif`; g.textAlign = 'center'; g.fillText(e.label, 0, 4); g.restore(); },
  globe(g, e) { circ(g, 0, -e.s * .25, e.s * .8, e.c); g.fillStyle = '#7fb069'; g.beginPath(); g.ellipse(-e.s * .3, -e.s * .45, e.s * .34, e.s * .24, .5, 0, 7); g.fill(); g.beginPath(); g.ellipse(e.s * .32, -e.s * .05, e.s * .28, e.s * .2, -.4, 0, 7); g.fill(); g.strokeStyle = '#8c5a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, e.s * .55); g.lineTo(0, e.s * .9); g.moveTo(-e.s * .5, e.s * .95); g.lineTo(e.s * .5, e.s * .95); g.stroke(); },
  cat(g, e) { g.fillStyle = e.c; g.beginPath(); g.ellipse(0, e.s * .25, e.s * .85, e.s * .5, 0, 0, 7); g.fill(); circ(g, e.s * .72, -e.s * .18, e.s * .44, e.c); tri(g, e.s * .42, -e.s * .5, e.s * .58, -e.s * .92, e.s * .78, -e.s * .52, e.c); tri(g, e.s * .82, -e.s * .55, e.s * 1.02, -e.s * .9, e.s * 1.08, -e.s * .42, e.c); g.strokeStyle = e.c; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-e.s * .8, e.s * .2); g.quadraticCurveTo(-e.s * 1.3, -e.s * .3, -e.s * 1.05, -e.s * .85); g.stroke(); circ(g, e.s * .86, -e.s * .24, 2.4, '#ffd166'); },
  plant(g, e) { tri(g, -e.s * .55, e.s * .9, e.s * .55, e.s * .9, e.s * .38, e.s * .25, '#b5651d'); tri(g, -e.s * .55, e.s * .9, -e.s * .38, e.s * .25, e.s * .38, e.s * .25, '#b5651d'); g.strokeStyle = e.c; g.lineWidth = 4.5; g.lineCap = 'round'; for (const a of [-.9, -.45, 0, .45, .9]) { g.beginPath(); g.moveTo(0, e.s * .3); g.quadraticCurveTo(Math.sin(a) * e.s, -e.s * .3, Math.sin(a) * e.s * 1.25, -e.s * .75 + Math.abs(a) * e.s * .3); g.stroke(); } },
  clock(g, e) { circ(g, 0, 0, e.s, e.c); g.strokeStyle = '#5a4030'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, e.s, 0, 7); g.stroke(); g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -e.s * .62); g.moveTo(0, 0); g.lineTo(e.s * .5, e.s * .3); g.stroke(); g.fillStyle = '#5a4030'; g.save(); g.scale(e.flip, 1); g.font = `bold ${e.s * .42}px sans-serif`; g.textAlign = 'center'; g.fillText(e.label, 0, e.s * .78); g.restore(); },
  scope(g, e) { g.strokeStyle = '#2c3440'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-e.s * .55, e.s); g.moveTo(0, 0); g.lineTo(e.s * .55, e.s); g.moveTo(0, 0); g.lineTo(0, e.s); g.stroke(); g.save(); g.rotate(-.62); g.fillStyle = e.c; rr(g, -e.s * .25, -e.s * .3, e.s * 1.6, e.s * .6, 7); g.fill(); pattern(g, e, -e.s * .25, -e.s * .3, e.s * 1.6, e.s * .6); g.fillStyle = '#33404f'; g.fillRect(e.s * 1.28, -e.s * .36, 9, e.s * .72); g.restore(); },
  planet(g, e) { circ(g, 0, 0, e.s * .72, e.c); pattern(g, e, -e.s * .72, -e.s * .72, e.s * 1.44, e.s * 1.44); g.strokeStyle = 'rgba(255,233,168,.9)'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, e.s * 1.25, e.s * .36, -.28, 0, 7); g.stroke(); },
  cow(g, e) { g.fillStyle = e.c; rr(g, -e.s, -e.s * .55, e.s * 1.85, e.s * 1.05, 12); g.fill(); g.fillStyle = '#5a4030'; g.beginPath(); g.ellipse(-e.s * .35, -e.s * .15, e.s * .4, e.s * .3, .4, 0, 7); g.fill(); g.beginPath(); g.ellipse(e.s * .4, e.s * .15, e.s * .32, e.s * .24, -.3, 0, 7); g.fill(); pattern(g, e, -e.s, -e.s * .55, e.s * 1.85, e.s * 1.05); g.fillStyle = e.c; rr(g, e.s * .8, -e.s * .72, e.s * .62, e.s * .72, 8); g.fill(); circ(g, e.s * 1.22, -e.s * .42, 3, '#222'); g.fillStyle = '#ffc8dd'; g.fillRect(e.s * 1.05, -e.s * .22, e.s * .38, e.s * .3); g.strokeStyle = '#8a7a6a'; g.lineWidth = 5; for (const dx of [-.72, -.35, .45, .75]) { g.beginPath(); g.moveTo(dx * e.s, e.s * .5); g.lineTo(dx * e.s, e.s * .95); g.stroke(); } },
  umbrella(g, e) { g.fillStyle = e.c; g.beginPath(); g.arc(0, 0, e.s, Math.PI, 0); g.fill(); pattern(g, e, -e.s, -e.s, e.s * 2, e.s); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (const a of [-.66, -.33, 0, .33, .66]) { g.beginPath(); g.moveTo(0, -e.s); g.lineTo(Math.sin(a * Math.PI / 2) * e.s, -Math.cos(a * Math.PI / 2) * e.s * .12); g.stroke(); } g.strokeStyle = '#2c3440'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, -e.s); g.lineTo(0, e.s * .85); g.arc(-6, e.s * .85, 6, 0, Math.PI); g.stroke(); },
  rain(g, e) { g.strokeStyle = e.c; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -e.s); g.lineTo(-4, e.s); g.stroke(); },
  puddle(g, e) { g.fillStyle = e.c; g.beginPath(); g.ellipse(0, 0, e.s, e.s * .26, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-e.s * .3, -2, e.s * .4, e.s * .1, 0, 0, 7); g.fill(); },
};

export function drawElement(g, e) {
  const p = PAINTERS[e.t]; if (!p) return;
  g.save(); g.translate(e.x, e.y); g.scale(e.flip, 1); g.rotate((e.rot || 0) * Math.PI / 180);
  p(g, e); g.restore();
}

export function drawPicture(g, scene, elements, t, view) {
  g.save();
  g.translate(view.ox, view.oy); g.scale(view.scale, view.scale);
  drawBackground(g, scene, t);
  for (const e of elements) drawElement(g, e);
  g.restore();
}
