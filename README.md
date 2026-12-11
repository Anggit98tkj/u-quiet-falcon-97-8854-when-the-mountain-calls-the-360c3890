[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Anggit98tkj/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Anggit98tkj/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls: The ASCII Roguelike

An original desktop browser roguelike drawn in ASCII. One seed builds one
mountain: nine connected regions, one quest (recover the relic, break the
curse, or drive out the beast), one true clue, and gear that gates the
Summit. Finish the quest and the pass changes behind you: rockfall seals
the direct route, a storm rises, and new wraiths stalk the way home.
Death ends the run, and the run reports its outcome.

## How to play

Open `game/index.html` in desktop Chrome, or serve it locally:

```
node serve.ts
```

then open http://localhost:8080. No network needed, no build step.

- Arrows / WASD (or HJKL): move, one turn per keypress
- Bump into a monster: attack it
- G: pick up what you stand on (clue, gear, relic, bell, potion)
- E: drink a healing potion
- . (period): wait a turn
- P: pause, R: new mountain after the run ends

Gear matters: the Torch lights the Dark Hollow, the Warm Cloak stops the
cold of the Frozen Shelf, the Iron Sword bites the Mountain Beast, and the
Wooden Shield softens every blow. The shrine clue in Region 2 tells you
which gear the Summit demands.

## Layout

- `main.ts`: the entrypoint; copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`).
- `game/index.html`: the page, no network requests.
- `game/src/config.js`: tuning, palette, region and quest names.
- `game/src/random.js`: the seeded random generator.
- `game/src/quest.js`: one seed, one quest, one true clue.
- `game/src/world.js`: the mountain, the rules, combat, the changed pass.
- `game/src/render.js`: drawing only, map viewport plus HUD panel.
- `game/src/input.js`: keyboard input, one keypress is one turn.
- `game/src/shots.js`: the four screenshot scenes, played by the real
  rules from seed 20261211.
- `screenshots/`: real renders of the game itself (cover first).

Art: original ASCII only. No itch.io art is used, and no borrowed code:
the only vendored file is make.fun's own game library.

## License

MIT. See LICENSE.
