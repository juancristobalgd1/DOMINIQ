import { applyAction } from "./rules.js";
import { createGame, type DealOptions } from "./setup.js";
import type { GameEvent, GameState } from "./state.js";

export function replayEvents(options: DealOptions, events: readonly GameEvent[]): GameState {
  let state = createGame(options);
  for (const event of events) {
    if (event.player !== state.currentPlayer) throw new Error("Invalid replay turn.");
    state = applyAction(state, event);
  }
  return state;
}
