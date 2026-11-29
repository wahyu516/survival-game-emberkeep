# Emberkeep

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/wahyu516/survival-game-emberkeep/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/wahyu516/survival-game-emberkeep/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberkeep — a lone keeper survives five days on the island of Veyra. Built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network — the game is static files under `game/`.

## Play

- **Move** WASD / arrow keys · **Gather** hold E near a tree, rock or berry bush
- **Craft** 1 campfire (5 wood + 3 stone), 2 shelter (8 wood), 3 spear (2 wood + 1 stone)
- **Eat** Q — berries and roast meat restore hunger
- **Strike** click — the spear drives wolves back

Gather by day, craft before dark. At night the wolves come out, and only the campfire's light keeps them at bay. Survive 5 days to win the island.

## Shots

The four screenshots under `screenshots/` are staged renders of the game itself: `?shot=day`, `?shot=build`, `?shot=night`, `?shot=dusk` (see `shots.json` and `game/src/shots.js`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=6px6by0a&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
