import { TILE_COUNT, tileId } from "../domain/tile.js";
import type { GameState, PlayerId } from "./state.js";

const PLAYER_IDS: readonly PlayerId[] = [0, 1, 2, 3];

export function validateGameState(state: GameState): string[] {
  const errors: string[] = [];
  if (!PLAYER_IDS.includes(state.currentPlayer)) errors.push("Invalid current player.");
  if (!Number.isInteger(state.consecutivePasses) || state.consecutivePasses < 0 || state.consecutivePasses > 4) {
    errors.push("Consecutive passes must be an integer from 0 to 4.");
  }
  if (state.hands.length !== 4) errors.push("A game must contain exactly four hands.");

  const seen = new Set<number>();
  const zones = [...state.hands.map((hand, player) => [`hand ${player}`, hand] as const), ["board", state.playedTiles] as const];
  for (const [zone, tiles] of zones) {
    for (const tile of tiles) {
      if (!Number.isInteger(tile.a) || !Number.isInteger(tile.b) || tile.a < 0 || tile.b > 6 || tile.a > tile.b) {
        errors.push(`Invalid tile in ${zone}.`);
        continue;
      }
      const id = tileId(tile);
      if (seen.has(id)) errors.push(`Duplicate tile ${id}.`);
      seen.add(id);
    }
  }
  if (seen.size !== TILE_COUNT) errors.push(`Expected all ${TILE_COUNT} tiles across hands and board; found ${seen.size}.`);
  if ((state.playedTiles.length === 0) !== (state.boardEnds === null)) {
    errors.push("Board ends must be null exactly when no tiles have been played.");
  }
  if (state.boardEnds?.some((pip) => !Number.isInteger(pip) || pip < 0 || pip > 6)) {
    errors.push("Board ends must contain pips from 0 to 6.");
  }
  if (state.status === "playing" && (state.consecutivePasses === 4 || state.hands.some((hand) => hand.length === 0))) {
    errors.push("A hand with four passes or an empty hand must be finished.");
  }
  if (state.status === "finished" && state.consecutivePasses < 4 && !state.hands.some((hand) => hand.length === 0)) {
    errors.push("A finished hand must be blocked or have an empty hand.");
  }
  if (state.events) {
    const plays = state.events.filter((event) => event.type === "play").length;
    if (plays !== state.playedTiles.length) errors.push("Event history does not match played tile count.");
    for (const event of state.events) if (!PLAYER_IDS.includes(event.player)) errors.push("Invalid player in event history.");
  }
  return errors;
}

export function assertValidGameState(state: GameState): void {
  const errors = validateGameState(state);
  if (errors.length) throw new Error(`Invalid game state:\n- ${errors.join("\n- ")}`);
}
