import { allTiles, tileId, type Tile } from "../domain/tile.js";
import { type GameState, type PlayerId } from "./state.js";

export interface DealOptions {
  readonly seed: string | number;
  readonly startingPlayer?: PlayerId;
}

function seedToUint32(seed: string | number): number {
  if (typeof seed === "number") {
    if (!Number.isFinite(seed)) throw new TypeError("Seed must be a finite number or string.");
    return seed >>> 0;
  }
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed: string | number): () => number {
  let value = seedToUint32(seed);
  return () => {
    value = (value + 0x6D2B79F5) | 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleTiles(tiles: readonly Tile[], seed: string | number): Tile[] {
  const shuffled = [...tiles];
  const random = createRandom(seed);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

export function createGame({ seed, startingPlayer = 0 }: DealOptions): GameState {
  if (![0, 1, 2, 3].includes(startingPlayer)) throw new RangeError("Invalid starting player.");
  const deck = shuffleTiles(allTiles(), seed);
  const hands = [0, 1, 2, 3].map((player) =>
    deck.filter((_, index) => index % 4 === player).slice(0, 7)
  ) as [Tile[], Tile[], Tile[], Tile[]];

  return {
    hands,
    boardEnds: null,
    playedTiles: [],
    currentPlayer: startingPlayer,
    consecutivePasses: 0,
    status: "playing",
    events: []
  };
}

export function dealSignature(state: GameState): string {
  return state.hands.map((hand) => hand.map(tileId).sort((a, b) => a - b).join(",")).join("|");
}
