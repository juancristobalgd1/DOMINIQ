import { sameTile, tilePips, tileId, type Tile } from "../domain/tile.js";
import { nextPlayer, type GameEvent, type GameState, type PlayerId, type PlaySide } from "./state.js";

export type { PlaySide } from "./state.js";
export type Action =
  | { readonly type: "play"; readonly tile: Tile; readonly side: PlaySide }
  | { readonly type: "pass" };

export function legalPlays(state: GameState, player: PlayerId = state.currentPlayer): Action[] {
  if (state.status !== "playing" || player !== state.currentPlayer) return [];
  const ends = state.boardEnds;
  const actions: Action[] = [];
  for (const tile of state.hands[player]) {
    if (!ends) {
      actions.push({ type: "play", tile, side: "right" });
      continue;
    }
    const [left, right] = ends;
    if (tile.a === left || tile.b === left) actions.push({ type: "play", tile, side: "left" });
    if (right !== left && (tile.a === right || tile.b === right)) actions.push({ type: "play", tile, side: "right" });
  }
  return actions;
}

export function canPass(state: GameState): boolean {
  return state.status === "playing" && legalPlays(state).length === 0;
}

export function applyAction(state: GameState, action: Action): GameState {
  if (state.status !== "playing") throw new Error("The hand is already finished.");
  const player = state.currentPlayer;
  const hands = state.hands.map((hand) => [...hand]) as [Tile[], Tile[], Tile[], Tile[]];
  let event: GameEvent;

  if (action.type === "pass") {
    if (!canPass(state)) throw new Error("Cannot pass while a legal play exists.");
    const consecutivePasses = state.consecutivePasses + 1;
    event = { type: "pass", player };
    return {
      ...state,
      hands,
      currentPlayer: nextPlayer(player),
      consecutivePasses,
      status: consecutivePasses >= 4 ? "finished" : "playing",
      events: [...(state.events ?? []), event]
    };
  }

  const legal = legalPlays(state).some((candidate) =>
    candidate.type === "play" && candidate.side === action.side && sameTile(candidate.tile, action.tile)
  );
  if (!legal) throw new Error("Illegal play.");
  const handIndex = hands[player].findIndex((tile) => tileId(tile) === tileId(action.tile));
  if (handIndex < 0) throw new Error("Tile is not in the current player's hand.");
  const [tile] = hands[player].splice(handIndex, 1);
  if (!tile) throw new Error("Tile removal failed.");

  let boardEnds: GameState["boardEnds"];
  if (!state.boardEnds) boardEnds = [tile.a, tile.b];
  else {
    const [left, right] = state.boardEnds;
    if (action.side === "left") boardEnds = [tile.a === left ? tile.b : tile.a, right];
    else boardEnds = [left, tile.a === right ? tile.b : tile.a];
  }
  event = { type: "play", player, tile, side: action.side };
  return {
    hands,
    boardEnds,
    playedTiles: [...state.playedTiles, tile],
    currentPlayer: nextPlayer(player),
    consecutivePasses: 0,
    status: hands[player].length === 0 ? "finished" : "playing",
    events: [...(state.events ?? []), event]
  };
}

export function remainingPips(state: GameState, player: PlayerId): number {
  return state.hands[player].reduce((total, tile) => total + tilePips(tile), 0);
}
