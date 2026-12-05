# SLINGSHOT ATLAS

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/huangrunxin200411-glitch/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/huangrunxin200411-glitch/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Make.fun best space exploration game — $175, 50 places, deadline 2026-12-07 20:00 CST.
Blind rounds; next round cutoff 2026-12-06 08:00 CST (round after that before the final).

## The game

Fly a ship across a generated chart of **24 star systems, 96 named worlds, 40 anomalies,
12 relic vaults and 8 fuel depots**. Chart 12 worlds before your fuel runs out.

**Signature mechanic — the gravity slingshot:** skim a star's corona and the star throws
you onward: a velocity kick along your pass, +1 banked charge, a little hull burnt for the
privilege. Press Shift to spend a banked charge for a free burn that costs no fuel.
Fuel is the game's clock: thrust burns it, slingshots do not.

- WASD / arrows — thrust (fuel burns, ship drifts)
- E / Space — scan the nearest uncharted world in range, dock to land when close
- Shift — spend a banked slingshot charge for a free burn
- P — pause

Scan pays 10 cr (planet survey), 25 cr (anomaly chart), 100 cr (vault chart); landing on a
planet charts it and pays 20 cr — only landings and vaults chart worlds, so sitting still
can never win. Opening a relic vault pays 120 cr; depots refuel to full. Asteroids cost 6 hull; the corona burns
hull if you linger inside a star. Win at 12 worlds charted; lose on hull 0 or adrift
with no fuel.

## Files

- `game/src/galaxy.js` — the chart generator (24 systems / 96 worlds / 40 anomalies / 12 vaults)
- `game/src/ship.js` — thrust, drift and the slingshot
- `game/src/world.js` — rules: scan, dock, asteroids, win/lose, discovery log
- `game/src/render.js` — the star chart, systems, planets, ship
- `game/src/hud.js` — resource bar, discovery log, minimap, title/pause/end screens
- `game/src/input.js`, `game/src/audio.js` — controls, synthesized sound (no files)
- `game/src/shots.js` — the three screenshot scenes (real rules, autopilot)
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — hands the game in via the kit's `buildDossier` (starter boilerplate)
- `screenshots/` — 1-start.jpg (cover), 2-play.jpg, 3-end.jpg, taken from the game's own code

## Status

- [x] Kit downloaded (2026-12-04), rules read
- [x] Game built, local logic test passed (autopilot charts 12 worlds, win fires)
- [x] Screenshots taken with Playwright (1280x800, JPEG)
- [x] `main.ts` dossier run clean (exit 0, `out/dossier.json` 337,894 bytes)
- [x] Kit check passed (thinking_reproduces 99.7% authored)
- [x] Public repo created, pushed, submitted for round 2

## Referral

Referral code: `5djcravp`
