// Bot interface: a bot is { name, style, bid(view) }.
// view = { order:{index,size,ceiling}, ordersLeft, myCapacity, myScore,
//          opponentCapacity, opponentScore, cost, seed, half, seat,
//          history: rows of this half so far (public: both bids, winner, profit) }
// bid(view) returns an integer bid (must be > cost and <= ceiling) or null to pass.
// Every reference bot is a pure function of the view: no clock, no Math.random,
// so a duel replays bit-for-bit from its seed.
import { seededRandom } from './duel-engine.js';

function clampBid(view, target) {
  const lo = view.cost + 1, hi = view.order.ceiling;
  if (view.myCapacity < view.order.size || lo > hi) return null;
  return Math.max(lo, Math.min(hi, Math.round(target)));
}
const margin = (v) => v.order.ceiling - v.cost;          // headroom above cost
const shareBid = (v, share) => clampBid(v, v.cost + margin(v) * share);

// --- Sprint: buys volume. Bids a hair above cost, trusts turnover over margin.
export const SprintBot = { name: 'Sprint', style: 'volume buyer — bids a hair above cost',
  bid: (v) => clampBid(v, v.cost + 1 + (v.order.size > 3 ? 1 : 0)) };

// --- Marge: margin hunter. Passes thin orders, keeps ~72% of the headroom.
export const MargeBot = { name: 'Marge', style: 'margin hunter — passes thin orders',
  bid: (v) => (margin(v) < 5 ? null : shareBid(v, 0.72)) };

// --- Taktik: capacity-aware. Spends capacity where profit per unit is best,
//     bids harder when the opponent is capacity-starved, eases off when ahead.
export const TaktikBot = { name: 'Taktik', style: 'capacity-aware, reads the opponent',
  bid: (v) => {
    const perUnit = margin(v) / v.order.size;
    if (v.ordersLeft > 6 && perUnit < 1.2) return null;            // save room for better orders
    const pressure = v.myCapacity / Math.max(1, v.ordersLeft);     // capacity per remaining order
    let share = pressure > 1.2 ? 0.22 : pressure > 0.7 ? 0.42 : 0.64;
    if (v.opponentCapacity < v.order.size) share = 0.9;            // uncontested: take the ceiling
    else if (v.opponentCapacity <= 4) share += 0.18;               // rival nearly full: bid soft
    if (v.myScore - v.opponentScore > 25) share += 0.1;            // protect a lead
    if (v.ordersLeft <= 3 && v.myCapacity >= v.order.size) share = Math.min(share, 0.3); // endgame dump
    return shareBid(v, share);
  } };

// --- Sniper: patient. Skips the early scramble, strikes fat orders and the endgame.
export const SniperBot = { name: 'Sniper', style: 'patient — fat orders and the endgame only',
  bid: (v) => {
    const perUnit = margin(v) / v.order.size;
    const late = v.ordersLeft <= 8;
    if (!late && perUnit < 2.4) return null;                       // wait for value
    if (v.ordersLeft > 3 && v.myCapacity <= 6 && perUnit < 3) return null; // keep powder dry
    return shareBid(v, late ? 0.28 : 0.45);
  } };

// --- Adaptiv: learns the opponent's bid share from public history and undercuts it.
export const AdaptivBot = { name: 'Adaptiv', style: 'learns your bid share, then undercuts',
  bid: (v) => {
    const oppSeat = 1 - v.seat;
    const seen = (v.history || []).filter((r) => (oppSeat === 0 ? r.bidA : r.bidB) !== null);
    if (seen.length < 3) return shareBid(v, 0.4);                  // probe while learning
    const shares = seen.map((r) => {
      const bid = oppSeat === 0 ? r.bidA : r.bidB;
      return (bid - r.size * 3) / Math.max(1, r.ceiling - r.size * 3);
    });
    const typical = shares.reduce((a, b) => a + b, 0) / shares.length;
    if (margin(v) < 2 && v.ordersLeft > 5) return null;
    if (typical < 0.18 && margin(v) / v.order.size < 2) return null; // rival bids at cost: don't chase
    // Just below their habit, but never below a 30% share — winning cheap is losing slowly.
    return shareBid(v, Math.max(0.3, typical - 0.06));
  } };

// --- Zufall-fix: seeded pseudo-random baseline (deterministic per seed/order/seat).
export const ZufallFixBot = { name: 'Zufall-fix', style: 'seeded random baseline',
  bid: (v) => {
    const rnd = seededRandom(v.seed * 7919 + v.order.index * 131 + v.half * 17 + v.seat * 101);
    if (rnd() < 0.15) return null;
    return clampBid(v, v.cost + 1 + rnd() * (margin(v) - 1));
  } };

// Three generations of one bot, for the version-comparison screen.
export const TaktikV1 = { name: 'Taktik v1', style: 'fixed 55% margin share',
  bid: (v) => shareBid(v, 0.55) };
export const TaktikV2 = { name: 'Taktik v2', style: 'capacity pressure only',
  bid: (v) => {
    const pressure = v.myCapacity / Math.max(1, v.ordersLeft);
    const share = pressure > 1.2 ? 0.25 : pressure > 0.7 ? 0.45 : 0.68;
    if (v.ordersLeft > 6 && margin(v) < 3) return null;
    return shareBid(v, share);
  } };
export const TaktikV3 = { name: 'Taktik v3', style: 'opponent-aware (current)',
  bid: TaktikBot.bid };

export const REFERENCE_BOTS = [SprintBot, MargeBot, TaktikBot, SniperBot, AdaptivBot, ZufallFixBot];

// Register your own bot: registerCustomBot('MyBot', view => view.cost + 2),
// then add it to a roster array and pass it to runDuel from duel-engine.js.
export function registerCustomBot(name, bidFunction, style = 'custom') {
  if (typeof bidFunction !== 'function') throw new Error('bid must be a function');
  return { name, style, bid: bidFunction };
}
