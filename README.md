# chipped-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/usahasampingan/chipped-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/usahasampingan/chipped-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**CHIPPED — every takeout chips the stone that threw it, and a chipped
stone curls +18% harder per chip: save your clean stones for the hammer.**

A complete curling game in the browser. Your eight stones are a rack you
manage across all 8 ends: granite-on-granite takeouts flake the thrower's
running band, chipped stones hook harder for the rest of the match, and
the skip's real decisions are all here — hammer and blank-or-take calls
with projected scores, the free-guard rule, measured scoring by caliper,
guards, draws, freezes and doubles. Three AI skips (club, provincial,
world) read the house and manage their own racks; an 8-skip championship
bracket pits you against 7 named rival skips; six challenge shots
(button draw, the double, the freeze, hammer for the win…) are judged in
stars. Sweeping visibly carries and straightens the stone, every delivery
can be replayed, and accuracy stats track your match. The broadcast view
stages the Bob-rendered 3D arena (tiered stands, crowd figures) with the
house filling the frame, a house-zoom inset plotting every stone at its
true position beside the skip's blank-or-take call, and a shot-call strip
(guard / draw / take-out / peel / sweep) lighting the live call.

Controls: mouse aims, hold + release sets the weight, A/D picks the turn,
hold space/mouse to sweep, Tab picks which stone from your rack to throw,
1/2/3 are guard/draw/takeout presets, B/T answer the blank-or-take card,
R replays the last shot.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node verify.mjs      # physics + scoring + chip-mechanic checks (31 tests)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
