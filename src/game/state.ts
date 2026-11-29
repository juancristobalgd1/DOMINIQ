import type { Tile } from "../domain/tile.js";

export type PlayerId = 0 | 1 | 2 | 3;
export type TeamId = "A" | "B";
export type GameStatus = "playing" | "finished";
export type BoardEnds = readonly [left: number, right: number] | null;
export type PlaySide = "left" | "right";

export type GameEvent =
  | { readonly type: "play"; readonly player: PlayerId; readonly tile: Tile; readonly side: PlaySide }
  | { readonly type: "pass"; readonly player: PlayerId };

export interface GameState {
  readonly hands: readonly [readonly Tile[], readonly Tile[], readonly Tile[], readonly Tile[]];
  readonly boardEnds: BoardEnds;
  readonly playedTiles: readonly Tile[];
  readonly currentPlayer: PlayerId;
  readonly consecutivePasses: number;
  readonly status: GameStatus;
  readonly events?: readonly GameEvent[];
}

export const TEAM_A: readonly PlayerId[] = [0, 2];
export const TEAM_B: readonly PlayerId[] = [1, 3];

export function teamOf(player: PlayerId): TeamId {
  return player % 2 === 0 ? "A" : "B";
}

export function nextPlayer(player: PlayerId): PlayerId {
  return ((player + 1) % 4) as PlayerId;
}
