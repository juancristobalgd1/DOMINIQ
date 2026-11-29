export interface Tile {
  readonly a: number;
  readonly b: number;
}

export const MAX_PIP = 6;
export const TILE_COUNT = 28;
export const HAND_SIZE = 7;

export function createTile(a: number, b: number): Tile {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b > MAX_PIP || a > b) {
    throw new RangeError(`Invalid tile: ${a}| ${b}`);
  }
  return Object.freeze({ a, b });
}

export function tileId({ a, b }: Tile): number {
  return (b * (b + 1)) / 2 + a;
}

export function tileFromId(id: number): Tile {
  if (!Number.isInteger(id) || id < 0 || id >= TILE_COUNT) {
    throw new RangeError(`Invalid tile id: ${id}`);
  }
  let b = 0;
  while (((b + 1) * (b + 2)) / 2 <= id) b++;
  return createTile(id - (b * (b + 1)) / 2, b);
}

export function tilePips({ a, b }: Tile): number {
  return a + b;
}

export function allTiles(): Tile[] {
  return Array.from({ length: TILE_COUNT }, (_, id) => tileFromId(id));
}

export function sameTile(left: Tile, right: Tile): boolean {
  return left.a === right.a && left.b === right.b;
}