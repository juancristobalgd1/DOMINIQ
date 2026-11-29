import { tilePips } from "../domain/tile.js";
import { applyAction, legalPlays, type Action } from "../game/rules.js";
import { teamOf, type GameState } from "../game/state.js";
import { scoreHand } from "../game/scoring.js";
import { infer, type Observation } from "./inference.js";
import { createPredictor } from "./opponent.js";
import { createDealSampler } from "./probability.js";

export interface SearchOptions {
  readonly samples?: number;
  readonly adaptive?: boolean;
  readonly random?: () => number;
}

export function rollout(state: GameState, predict?: ReturnType<typeof createPredictor>): GameState {
  while (state.status === "playing") {
    const actions = legalPlays(state);
    const action = predict ? predict(state.currentPlayer, actions, state.boardEnds) : actions.reduce<Action | undefined>((best, candidate) =>
      candidate.type === "play" && (!best || best.type === "pass" ||
        tilePips(candidate.tile) > tilePips(best.tile)) ? candidate : best, undefined);
    state = applyAction(state, action ?? { type: "pass" });
  }
  return state;
}

/** Root-level Monte Carlo over feasible hidden deals, with a local-hand rollout policy. */
export function search(view: Observation, { samples = 64, random = Math.random, adaptive = false }: SearchOptions = {}) {
  if (!Number.isSafeInteger(samples) || samples < 1) throw new RangeError("Invalid sample count.");
  const predict = adaptive ? createPredictor(view.events) : undefined;
  const sample = createSimulationSampler(view, random);
  const state = sample();
  const plays = legalPlays(state);
  const actions: Action[] = plays.length ? plays : [{ type: "pass" }];
  const totals = actions.map(() => 0);
  for (let i = 0; i < samples; i++) {
    const deal = i === 0 ? state : sample();
    actions.forEach((action, j) => {
      const result = scoreHand(rollout(applyAction(deal, action), predict));
      totals[j] = totals[j]! + (teamOf(view.player) === "A" ? result.differentialA : result.differentialB);
    });
  }
  return actions.map((action, i) => ({ action, score: totals[i]! / samples }))
    .sort((a, b) => b.score - a.score);
}

export function createSimulationSampler(view: Observation, random: () => number) {
  const { boardEnds, candidates } = infer(view);
  let passes = 0;
  for (let i = view.events.length - 1; i >= 0 && view.events[i]!.type === "pass"; i--) passes++;
  if (passes >= 4 || candidates.some(c => c.remaining === 0)) throw new Error("Hand already finished.");
  const sample = createDealSampler(view, random);
  const playedTiles = view.events.flatMap(e => e.type === "play" ? [e.tile] : []);
  return (): GameState => ({
    hands: sample(), boardEnds, currentPlayer: view.player, consecutivePasses: passes,
    playedTiles,
    events: view.events, status: "playing"
  });
}
