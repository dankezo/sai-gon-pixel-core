export const ROUND = 60000, BITE = 1350;
const castDelay = (random) => 1800 + Math.floor(Math.max(0, Math.min(.999999, random)) * 2100);
export function fresh() {
  return {phase:'ready', end:0, due:0, fish:0, message:'ready'};
}
export function advance(s, now, rnd = Math.random) {
  if (s.phase === 'ready' || s.phase === 'done') return s;
  if (now >= s.end) return {...s, phase:'done', message:s.fish >= 3 ? 'stamp' : 'done'};
  if (s.phase === 'waiting' && now >= s.due) {
    if (now >= s.due + BITE) return {...s, due:now + castDelay(rnd()), message:'miss'};
    return {...s, phase:'bite', message:'bite'};
  }
  if (s.phase === 'bite' && now >= s.due + BITE)
    return {...s, phase:'waiting', due:now + castDelay(rnd()), message:'miss'};
  return s;
}
export function action(s, now, rnd = Math.random) {
  if (s.phase === 'ready' || s.phase === 'done')
    return {phase:'waiting', end:now + ROUND, due:now + castDelay(rnd()), fish:0, message:'waiting'};
  const a = advance(s, now, rnd);
  // A late tap can arrive before the next paint. Keep the missed-cast state and its new timer.
  if (a.phase === 'done' || (a !== s && a.message === 'miss')) return a;
  if (a.phase === 'bite')
    return {...a, phase:'waiting', due:now + castDelay(rnd()), fish:a.fish + 1, message:a.fish === 2 ? 'earned' : 'caught'};
  return {...a, message:'early'};
}
export function seconds(s, now) {
  return s.phase === 'ready' ? 60 : Math.max(0, Math.ceil((s.end - now) / 1000));
}
