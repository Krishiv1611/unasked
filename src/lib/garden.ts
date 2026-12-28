export type Side = 3 | 4 | 5;

export function garden(side: Side) {
  return { fence: 4 * side, ground: side * side };
}
