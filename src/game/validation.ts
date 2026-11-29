import { TILE_COUNT, tileId } from "../domain/tile.js";
import { nextPlayer, type GameState, type PlayerId } from "./state.js";

const PLAYER_IDS: readonly PlayerId[] = [0, 1, 2, 3];

export function validateGameState(state: GameState): string[] {
  const errors: string[] = [];
  if (!PLAYER_IDS.includes(state.currentPlayer)) errors.push("Invalid current player.");
  if (!Number.isInteger(state.consecutivePasses) || state.consecutivePasses < 0 || state.consecutivePasses > 4) {
    errors.push("Consecutive passes must be an integer from 0 to 4.");
  }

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
    const eventTiles = new Set<number>();
    let trailingPasses = 0;
    state.events.forEach((event, index) => {
      if (!PLAYER_IDS.includes(event.player)) errors.push("Invalid player in event history.");
      if (index > 0 && event.player !== nextPlayer(state.events![index - 1]!.player)) {
        errors.push("Event history contains an invalid turn sequence.");
      }
      if (event.type === "play") {
        const id = tileId(event.tile);
        if (eventTiles.has(id)) errors.push("Event history plays the same tile more than once.");
        eventTiles.add(id);
        trailingPasses = 0;
      } else trailingPasses++;
    });
    const playedIds = new Set(state.playedTiles.map(tileId));
    if (eventTiles.size !== playedIds.size || [...eventTiles].some((id) => !playedIds.has(id))) {
      errors.push("Event history does not match the played tiles.");
    }
    if (trailingPasses !== state.consecutivePasses) errors.push("Event history does not match consecutive passes.");
    const last = state.events.at(-1);
    if (last && nextPlayer(last.player) !== state.currentPlayer) errors.push("Event history does not match current player.");
  }
  return errors;
}

export function assertValidGameState(state: GameState): void {
  const errors = validateGameState(state);
  if (errors.length) throw new Error(`Invalid game state:\n- ${errors.join("\n- ")}`);
}
