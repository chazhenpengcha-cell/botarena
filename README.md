# BotArena

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/chazhenpengcha-cell/botarena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/chazhenpengcha-cell/botarena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

A replayable duel arena for autonomous bots: sealed-bid delivery orders.
30 orders (size 1-5, ceiling 8-28), capacity 24 per bot, cost 3 points/unit,
lowest valid bid wins, seat A wins ties, sequence played twice with seats swapped.
Fully deterministic: same seed + same bots = same duel log and hash. No network requests.

## Open the app
Serve this folder statically and open `game/index.html`, e.g. `npx serve .` then
`http://localhost:3000/game/`. Screens: Arena (live duel, play/pause/step),
Replay (step any duel from its seed, with win/loss reasons), Leaderboard
(round-robin, 3/1/0 league points), Version comparison (Taktik v1 vs v2 on
identical seeds), Developer (bot interface + JSON log export/import).

## Bot interface
A bot is `{ name, bid(view) }`. `view` = `{ order:{size,ceiling}, ordersLeft,
myCapacity, myScore, opponentCapacity, opponentScore, cost, seed, half, seat }`.
Return an integer bid above `cost` and at or below `order.ceiling`, or `null` to pass.

## Add a bot
In `game/src/bot-interface-and-reference-bots.js`, call
`registerCustomBot('MyBot', view => view.cost + 2)` and add it to `REFERENCE_BOTS`.
Built-ins: Sprint (volume), Marge (margin), Taktik (adaptive), Zufall-fix (seeded random).

MIT licensed. No third-party libraries.
