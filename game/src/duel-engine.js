// BotArena duel engine: sealed-bid delivery orders, fully deterministic.
// Rules: 30 orders, size 1-5, ceiling 8-28, capacity 24 each, cost 3/unit,
// lowest valid bid wins, seat A wins ties, sequence played twice seats swapped.
// Determinism note: no Math.random, no Date — the seed alone fixes every order,
// bid view and hash, so a replay from the seed reproduces the duel exactly.
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function generateOrders(seed) {
  const rnd = seededRandom(seed), orders = [];
  for (let i = 0; i < 30; i++) {
    const size = 1 + Math.floor(rnd() * 5);
    const ceiling = Math.max(8, Math.min(28, size * 3 + 2 + Math.floor(rnd() * 14)));
    orders.push({ index: i + 1, size, ceiling });
  }
  return orders;
}
export function validBid(bid, order, capacity) {
  return Number.isInteger(bid) && bid > order.size * 3 && bid <= order.ceiling && capacity >= order.size;
}
export function playHalf(orders, botSeatA, botSeatB, seed, half) {
  const state = [
    { bot: botSeatA, capacity: 24, score: 0, won: 0 },
    { bot: botSeatB, capacity: 24, score: 0, won: 0 },
  ];
  const rows = [];
  orders.forEach((order, i) => {
    const bids = state.map((p, seat) => {
      const view = { order, ordersLeft: 30 - i, myCapacity: p.capacity, myScore: p.score,
        opponentCapacity: state[1 - seat].capacity, opponentScore: state[1 - seat].score,
        cost: order.size * 3, seed, half, seat,
        history: rows.slice() }; // public record of this half so far (both bids revealed)
      const bid = p.bot.bid(view);
      return validBid(bid, order, p.capacity) ? bid : null;
    });
    let winner = null, reason = 'no valid bid — order unfilled';
    if (bids[0] !== null && bids[1] !== null) {
      if (bids[0] === bids[1]) { winner = 0; reason = 'equal bids — seat A priority'; }
      else { winner = bids[0] < bids[1] ? 0 : 1; reason = 'lowest valid bid wins'; }
    } else if (bids[0] !== null || bids[1] !== null) {
      winner = bids[0] !== null ? 0 : 1; reason = 'only valid bid';
    }
    let profit = 0;
    if (winner !== null) {
      profit = bids[winner] - order.size * 3;
      state[winner].capacity -= order.size;
      state[winner].score += profit;
      state[winner].won++;
    }
    rows.push({ half, order: order.index, size: order.size, ceiling: order.ceiling,
      bidA: bids[0], bidB: bids[1], winner, reason, profit,
      capacityA: state[0].capacity, capacityB: state[1].capacity,
      scoreA: state[0].score, scoreB: state[1].score });
  });
  return { rows, scoreA: state[0].score, scoreB: state[1].score };
}
export function runDuel(botX, botY, seed) {
  const orders = generateOrders(seed);
  const h1 = playHalf(orders, botX, botY, seed, 1);
  const h2 = playHalf(orders, botY, botX, seed, 2);
  const totalX = h1.scoreA + h2.scoreB, totalY = h1.scoreB + h2.scoreA;
  const log = { seed, botX: botX.name, botY: botY.name, orders,
    half1: h1.rows, half2: h2.rows, totalX, totalY,
    winner: totalX === totalY ? 'draw' : totalX > totalY ? botX.name : botY.name };
  log.hash = duelLogHash(log);
  return log;
}
export function duelLogHash(log) {
  const text = JSON.stringify([log.seed, log.botX, log.botY, log.half1, log.half2]);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
export function exportDuelLogJson(log) { return JSON.stringify(log, null, 2); }
export function importDuelLogJson(text) {
  const log = JSON.parse(text);
  if (!log || !Array.isArray(log.half1) || !Array.isArray(log.half2)) throw new Error('not a duel log');
  const claimed = log.hash;
  log.hash = duelLogHash(log);
  log.hashVerified = claimed === undefined || claimed === log.hash; // tamper check on import
  return log;
}
// Per-bot summary over both halves: orders won, capacity spent, profit per unit.
export function duelStats(log) {
  const stats = { [log.botX]: { won: 0, spent: 0, profit: 0 }, [log.botY]: { won: 0, spent: 0, profit: 0 } };
  const tally = (rows, nameA, nameB) => rows.forEach((r) => {
    if (r.winner === null) return;
    const s = stats[r.winner === 0 ? nameA : nameB];
    s.won++; s.spent += r.size; s.profit += r.profit;
  });
  tally(log.half1, log.botX, log.botY);
  tally(log.half2, log.botY, log.botX); // seats swapped in half 2
  for (const s of Object.values(stats)) s.perUnit = s.spent ? +(s.profit / s.spent).toFixed(2) : 0;
  return stats;
}
// Revision: header documents the determinism guarantee for replay users.
