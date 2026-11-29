import { allTiles, HAND_SIZE, tileId, type Tile } from "../domain/tile.js";
import type { BoardEnds, GameEvent, GameState, PlayerId } from "../game/state.js";

const PLAYERS = [0, 1, 2, 3] as const;

export interface Observation {
  readonly player: PlayerId;
  readonly hand: readonly Tile[];
  readonly events: readonly GameEvent[];
}

export function observe(state: GameState, player: PlayerId): Observation {
  if (!state.events || state.events.filter(e => e.type === "play").length !== state.playedTiles.length)
    throw new Error("Complete public history required.");
  return { player, hand: state.hands[player], events: state.events };
}

export function infer({ player, hand, events }: Observation) {
  const excluded = [0, 0, 0, 0];
  const remaining = [HAND_SIZE, HAND_SIZE, HAND_SIZE, HAND_SIZE];
  const seen = new Set(hand.map(tileId));
  let ends: BoardEnds = null;
  for (const event of events) {
    const p = event.player;
    if (event.type === "pass") {
      if (!ends) throw new Error("Pass before opening.");
      excluded[p] = excluded[p]! | (1 << ends[0]) | (1 << ends[1]);
      continue;
    }
    const { tile, side } = event;
    const id = tileId(tile);
    if (seen.has(id)) throw new Error("Duplicate observed tile.");
    if (excluded[p]! & ((1 << tile.a) | (1 << tile.b))) throw new Error("Contradictory history.");
    seen.add(id);
    remaining[p] = remaining[p]! - 1;
    if (remaining[p]! < 0) throw new Error("Too many plays.");
    if (!ends) ends = [tile.a, tile.b];
    else {
      const pip: number = ends[side === "left" ? 0 : 1];
      if (tile.a !== pip && tile.b !== pip) throw new Error("Invalid connection.");
      const other = tile.a === pip ? tile.b : tile.a;
      ends = side === "left" ? [other, ends[1]] : [ends[0], other];
    }
  }
  if (remaining[player] !== hand.length) throw new Error("Inconsistent hand size.");
  const unknown = allTiles().filter(tile => !seen.has(tileId(tile)));
  const candidates = PLAYERS.map(p => ({
    player: p,
    remaining: remaining[p]!,
    excludedPips: excluded[p]!,
    tiles: p === player ? [...hand] : remaining[p] === 0 ? [] :
      unknown.filter(tile => !(excluded[p]! & ((1 << tile.a) | (1 << tile.b))))
  }));
  return { candidates, unknown, boardEnds: ends };
}
