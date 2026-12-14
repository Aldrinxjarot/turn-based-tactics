# Emberfall Tactics

![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Aldrinxjarot/turn-based-tactics/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Aldrinxjarot/turn-based-tactics/reward.svg)

A complete turn-based tactics game in the browser, built for the
[make.fun best turn-based tactics game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

Lead five ember knights — knight, archer, mage, cleric and scout — across
two maps: cross the river at **Ember Ford**, then break the gate line of the
**Ashen Keep** and bring down the Grave Warden. Every unit moves on a grid
shaped by terrain (forest and hills grant evade, forts heal, rivers block),
attacks with a battle forecast that previews damage, hit chance, crit and
the counterattack before you commit, and brings an ability that combines
with the others: the mage's splashing fireball, the cleric's mend, the
scout's post-strike dash. The enemy AI plans each activation by expected
damage, kill-securing, focus on the wounded and defensive terrain.

## Play

Serve `game/` with any static server and open `index.html` — no build step,
no network. Mouse/touch to select, move and attack; arrows + Enter, Tab,
E and Esc on the keyboard.

## Approach

Plain ES modules, one job per file, no library:

- `game/src/data.js` — terrain, unit classes, abilities and the two maps.
- `game/src/engine.js` — battle state, Dijkstra movement, combat maths,
  forecast, abilities and the enemy AI planner. Pure logic, unit-tested by
  simulating hundreds of AI-vs-AI battles to tune balance.
- `game/src/render.js` — canvas terrain, range overlays, unit silhouettes,
  HP bars and floating combat numbers.
- `game/src/ui.js` — turn-order strip, unit card, battle forecast, log,
  phase banner and victory/defeat overlay.
- `game/src/input.js` — mouse, touch and keyboard as tile intents.
- `game/src/audio.js` — synthesised WebAudio effects, no assets.
- `game/src/shots.js` — stages genuine mid-battle states for screenshots.
- `game/src/main.js` — game flow wiring it together.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit's `buildDossier`.
