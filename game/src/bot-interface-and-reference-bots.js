// Bot interface: a bot is { name, bid(view) } where view = { order:{size,ceiling},
// ordersLeft, myCapacity, myScore, opponentCapacity, opponentScore, cost, seed, half, seat }.
// bid(view) returns an integer bid (must be > cost and <= ceiling) or null to pass.
import { seededRandom } from './duel-engine.js';

function clampBid(view, target) {
  const lo = view.cost + 1, hi = view.order.ceiling;
  if (view.myCapacity < view.order.size || lo > hi) return null;
  return Math.max(lo, Math.min(hi, Math.round(target)));
}
export const SprintBot = { name: 'Sprint', style: 'bids low to win volume',
  bid: (v) => clampBid(v, v.cost + 1 + (v.order.size > 3 ? 1 : 0)) };
export const MargeBot = { name: 'Marge', style: 'bids for margin, passes thin orders',
  bid: (v) => (v.order.ceiling - v.cost < 5 ? null : clampBid(v, v.cost + (v.order.ceiling - v.cost) * 0.72)) };
export const TaktikBot = { name: 'Taktik', style: 'adapts to capacity and orders left',
  bid: (v) => {
    const pressure = v.myCapacity / Math.max(1, v.ordersLeft);
    const share = pressure > 1.2 ? 0.25 : pressure > 0.7 ? 0.45 : 0.68;
    if (v.ordersLeft > 6 && v.order.ceiling - v.cost < 3) return null;
    return clampBid(v, v.cost + (v.order.ceiling - v.cost) * share);
  } };
export const ZufallFixBot = { name: 'Zufall-fix', style: 'seeded pseudo-random, deterministic',
  bid: (v) => {
    const rnd = seededRandom(v.seed * 7919 + v.order.index * 131 + v.half * 17 + v.seat * 101);
    if (rnd() < 0.15) return null;
    return clampBid(v, v.cost + 1 + rnd() * (v.order.ceiling - v.cost - 1));
  } };
// Two versions of one bot, for the version-comparison screen.
export const TaktikV1 = { name: 'Taktik v1', style: 'fixed 55% margin share',
  bid: (v) => clampBid(v, v.cost + (v.order.ceiling - v.cost) * 0.55) };
export const TaktikV2 = { name: 'Taktik v2', style: 'capacity-aware share (current)',
  bid: TaktikBot.bid };
export const REFERENCE_BOTS = [SprintBot, MargeBot, TaktikBot, ZufallFixBot];
export function registerCustomBot(name, bidFunction) {
  if (typeof bidFunction !== 'function') throw new Error('bid must be a function');
  return { name, style: 'custom', bid: bidFunction };
}
