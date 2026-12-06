export function catShuffle(random: () => number = Math.random) {
  const first = Math.floor(random() * 3);
  const moves: number[][] = [];
  let previous = -1,
    destination = first;
  const swaps = 7 + Math.floor(random() * 2);
  for (let i = 0; i < swaps; i++) {
    let pair = Math.floor(random() * 3);
    if (i === 0) pair = first;
    if (pair === previous) pair = (pair + 1 + Math.floor(random() * 2)) % 3;
    const a = pair,
      b = (pair + 1) % 3;
    moves.push([a, b]);
    previous = pair;
    destination = destination === a ? b : destination === b ? a : destination;
  }
  if (first === destination) {
    const other = (first + 1) % 3;
    moves.push([first, other]);
    destination = other;
  }
  const reveal = 1.38,
    interval = 0.39,
    end = reveal + interval * moves.length;
  function covers(elapsed: number) {
    const slots = [0, 1, 2],
      u = Math.max(0, (elapsed - reveal) / interval),
      count = Math.min(moves.length, Math.floor(u));
    for (let i = 0; i < count; i++) {
      const [a, b] = moves[i];
      [slots[a], slots[b]] = [slots[b], slots[a]];
    }
    const out = slots.map((piece, slot) => ({ piece, slot, depth: 0 }));
    if (count === moves.length) return out;
    const [a, b] = moves[count],
      fraction = elapsed < reveal ? 0 : u - count;
    const s = fraction * fraction * (3 - 2 * fraction),
      arc = Math.sin(Math.PI * fraction);
    out[a].slot = a + (b - a) * s;
    out[b].slot = b + (a - b) * s;
    out[a].depth = -13 * arc;
    out[b].depth = 11 * arc;
    return out;
  }
  return { first, destination, reveal, end, covers };
}
