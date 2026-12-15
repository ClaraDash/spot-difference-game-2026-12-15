# spot-difference-game-2026-12-15

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ClaraDash/spot-difference-game-2026-12-15/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/ClaraDash/spot-difference-game-2026-12-15/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Twin Lanterns 双生灯塔 — 120 differences across 12 scenes.** Every harbour,
night market, reef and rainy street exists twice — almost. The twin picture
hides 10 differences: a colour swapped, a lantern vanished, a boat flipped, a
sign re-labelled, a turtle re-patterned… Click either picture to ring one on
both, beat the clock, and keep your streak alive.

![Lantern Harbour: five found, five still hiding](screenshots/1-harbour.jpg)

## The systems

- **12 procedurally drawn scenes** — Lantern Harbour, Night Market, Twin
  Lighthouses, Moon Garden, Old Station, Snow Cabin, Coral Reef, Grand
  Library, Harvest Fair, Observatory Hill, Sunny Farm, Rainy Street. Every
  picture is code-drawn on canvas (no image assets), dozens of elements deep,
  and seeded, so no two visits hide the same tricks.
- **8 kinds of difference** — colour, vanish, appear, resize, flip, pattern,
  label/number, and shift, spread fairly across the picture.
- **Timer, streaks, penalties** — fast finds chain a streak worth bonus
  points; a wrong click breaks it and burns 5 seconds (10 on Expert). The big
  counter always shows how many remain, with a checklist strip below.
- **3 difficulties** — Casual (7 diffs · 4:00 · 5 hints), Classic
  (10 · 3:00 · 3 hints), Expert (10 · 2:00 · 1 hint).
- **Hints** — a lantern glow circles one hiding spot for a few seconds.
- **Zoom + magnifier** — zoom both twins together to 1.6×/2.2× and drag to
  pan, or toggle a hand lens that follows your mouse.
- **Stars & unlocking** — clear a scene to unlock the next; up to ★★★ per
  scene, 36 stars in all, saved in localStorage with best scores.
- **Daily challenge** — one seeded twin per day, the same for everyone.
- **Endless mode** — clear a scene, roll straight into the next random twin
  with your score carried over and bonus time per round.
- **Settlement screen** — found count, time left, accuracy, best streak,
  score and stars after every round; pause, help, mute and restart included.
- Synthesized WebAudio chimes (rising with your streak), mistake buzz, hint
  shimmer and a win arpeggio. No network, no assets, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Any static file server pointed at `game/` works too; `game/index.html` is the
whole game (ES modules under `game/src/`, split by job: seeded RNG, scene
recipes, difference generation, canvas painters, synthesized audio, main
state machine, self-test).

Append `?test=1` to run the built-in logic self-test in the page
(75 checks; also runnable headless with `node game/src/selftest.js`).

## Controls

| Input | Action |
| --- | --- |
| Mouse click (either picture) | Mark a difference |
| Drag while zoomed | Pan both pictures together |
| Arrow keys + Space | Move crosshair, mark |
| H / Z / L | Hint / zoom / magnifier lens |
| P / M / Esc | Pause / mute / scene map |

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
