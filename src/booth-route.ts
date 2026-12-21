export const BOOTH_MAP = "ducba";
export const BOOTH_LENGTH = 90_000;
export type BoothResult = "finished" | "timeout";
export function isStreetBooth(search: string) {
  return new URLSearchParams(search).get("booth") === BOOTH_MAP;
}
export function createBoothRun() {
  return {deadline: 0, stamped: false, photographed: false, result: null as BoothResult | null};
}
export type BoothRun = ReturnType<typeof createBoothRun>;
export function boothFinish(run: BoothRun, now: number, exitReached: boolean): BoothResult | null {
  if (!run.deadline || run.result) return run.result;
  if (now >= run.deadline) return "timeout";
  return exitReached && run.stamped ? "finished" : null;
}
export function boothSeconds(run: BoothRun, now: number) {
  return Math.ceil(Math.max(0, run.deadline ? run.deadline - now : BOOTH_LENGTH) / 1000);
}
