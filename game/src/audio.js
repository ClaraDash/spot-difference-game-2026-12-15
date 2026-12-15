// Synthesized WebAudio: find chime, mistake buzz, hint shimmer, win arpeggio.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slide = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  found: (streak) => { const base = 523 * Math.pow(2, Math.min(streak, 8) / 12); tone(base, 0.16, 'sine', 0.18); tone(base * 1.5, 0.22, 'sine', 0.15, 0.07); },
  mistake: () => tone(160, 0.22, 'sawtooth', 0.1, 0, -70),
  hint: () => { tone(880, 0.3, 'sine', 0.1); tone(1174, 0.36, 'sine', 0.08, 0.1); },
  tick: () => tone(980, 0.05, 'square', 0.05),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, i * 0.11)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, i * 0.16)),
};
