/** Read the same landmark and player positions used by the original map.
 *  A neutral prompt near the sign avoids a flickering left/right arrow. */
export function boothDirection(stamped: boolean, player: number, sign: number) {
  if (stamped) return 'finish';
  if (Math.abs(player - sign) <= 26) return 'interact';
  return player < sign ? 'right' : 'left';
}
