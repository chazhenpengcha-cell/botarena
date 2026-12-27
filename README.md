# BotArena

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/chazhenpengcha-cell/botarena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/chazhenpengcha-cell/botarena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

A replayable duel arena for autonomous bots: sealed-bid delivery orders.
30 orders (size 1-5, ceiling 8-28), capacity 24 per bot, cost 3 points/unit,
lowest valid bid wins, seat A wins ties, sequence played twice with seats swapped.
Fully deterministic: same seed + same bots = same duel log and hash. No network requests.

## Screens
Serve this folder statically and open `game/index.html`, e.g. `npx serve .` then
`http://localhost:3000/game/`.

- **Arena** — live duel stage: robot fighters, sealed bids revealed, score race
  bar, capacity pips, momentum chart, play/pause/step/scrub across both halves.
- **Replay** — step any duel from its seed; every order shows both bids, the
  winner and why (lowest bid, seat-A tie priority, only valid bid, unfilled).
- **Leaderboard** — 6-bot round-robin, both seat orders, 5 seeds, 150 duels,
  3/1/0 league points, form and average score.
- **Version comparison** — Taktik v1 (fixed share) vs v2 (capacity pressure)
  vs v3 (opponent-aware) on identical opponents and seeds.
- **Developer** — bot interface, preset-strategy playground, JSON log
  export/import with hash verification on import.

## The bots
- **Sprint** — volume buyer, bids a hair above cost.
- **Marge** — margin hunter, passes thin orders.
- **Taktik** — capacity-aware, reads opponent capacity and score.
- **Sniper** — patient; fat orders and the endgame only.
- **Adaptiv** — learns the opponent's bid share from public history, undercuts.
- **Zufall-fix** — seeded pseudo-random baseline (deterministic).

## Bot interface
A bot is `{ name, style, bid(view) }`. `view` = `{ order:{index,size,ceiling},
ordersLeft, myCapacity, myScore, opponentCapacity, opponentScore, cost, seed,
half, seat, history }` where `history` is every earlier row of this half with
both bids revealed. Return an integer bid above `cost` and at or below
`order.ceiling`, or `null` to pass; invalid bids count as a pass.

## Add a bot
In `game/src/bot-interface-and-reference-bots.js`, call
`registerCustomBot('MyBot', view => view.cost + 2)` and add it to `REFERENCE_BOTS`.

MIT licensed. No third-party libraries.
