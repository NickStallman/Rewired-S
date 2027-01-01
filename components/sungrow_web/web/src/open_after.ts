// When to leave for the page of the Sungrow original after a switch. No DOM, unit-tested.
//
// The original answers under https with its own certificate. Unless the browser already trusts it,
// the page here cannot see whether it is up, so a fixed wait decides.
export const OPEN_AFTER_S = 120;

/** Address of the same stick under https. */
export function originalUrl(hostname: string): string {
  return `https://${hostname}/`;
}

/** Seconds left before the original is opened. `seen` = answers over https in a row. */
export function secondsLeft(secs: number, seen: number): number {
  return seen >= 2 ? 0 : Math.max(0, OPEN_AFTER_S - secs);
}
