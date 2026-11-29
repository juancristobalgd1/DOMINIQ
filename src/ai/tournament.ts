import { tilePips } from "../domain/tile.js";
import { createGame, createRandom } from "../game/setup.js";
import { applyAction, legalPlays, type Action } from "../game/rules.js";
import { scoreHand } from "../game/scoring.js";
import { createMatch, recordHandResult, DEFAULT_TARGET_SCORE } from "../game/match.js";
import type { GameState, PlayerId } from "../game/state.js";
import { observe, type Observation } from "./inference.js";
import { rankActions } from "./strategy.js";
import { search } from "./search.js";
import { ismcts } from "./ismcts.js";
import { hybrid } from "./hybrid.js";

export type Policy = (view: Observation, actions: readonly Action[], random: () => number) => Action;
export const randomPolicy: Policy = (_, actions, random) => actions[Math.floor(random() * actions.length)]!;
export const greedyPolicy: Policy = (_, actions) => actions.reduce((best, action) =>
  action.type === "play" && (best.type === "pass" || tilePips(action.tile) > tilePips(best.tile)) ? action : best);
export const heuristicPolicy: Policy = view => rankActions(view)[0]!.action;
export const monteCarloPolicy = (samples = 64): Policy =>
  (view, _, random) => search(view, { samples, random })[0]!.action;

export const ismctsPolicy = (samples = 256): Policy =>
  (view, _, random) => ismcts(view, { samples, random })[0]!.action;

export const hybridPolicy = (samples = 256, searchWeight = 0.35): Policy =>
  (view, _, random) => hybrid(view, { samples, searchWeight, random })[0]!.action;

export const adaptivePolicy = (samples = 256, searchWeight = 0.35): Policy =>
  (view, _, random) => hybrid(view, { samples, searchWeight, random, adaptive: true })[0]!.action;

export interface TournamentOptions {
  readonly pairs?: number;
  readonly seed?: number | string;
  readonly targetScore?: number;
  readonly maxHands?: number;
}

export function tournament(first: Policy, second: Policy, {
  pairs = 10, seed = 0, targetScore = DEFAULT_TARGET_SCORE, maxHands = 100
}: TournamentOptions = {}) {
  if (![pairs, maxHands].every(n => Number.isSafeInteger(n) && n > 0))
    throw new RangeError("Invalid tournament limits.");
  const results = { matches: 0, wins: 0, losses: 0, unfinished: 0, hands: 0, differential: 0 };
  for (let pair = 0; pair < pairs; pair++) {
    for (const swapped of [false, true]) {
      let match = createMatch(targetScore);
      const policies = swapped ? [second, first] : [first, second];
      for (let h = 0; h < maxHands && match.status === "playing"; h++) {
        const handSeed = JSON.stringify([seed, pair, h]);
        const random = createRandom(handSeed + ":policy");
        let state: GameState = createGame({ seed: handSeed, startingPlayer: (h % 4) as PlayerId });
        while (state.status === "playing") {
          const actions = legalPlays(state);
          const policy = policies[state.currentPlayer % 2]!;
          state = applyAction(state, policy(observe(state, state.currentPlayer),
            actions.length ? actions : [{ type: "pass" }], random));
        }
        const score = scoreHand(state);
        results.differential += swapped ? score.differentialB : score.differentialA;
        results.hands++;
        match = recordHandResult(match, state);
      }
      results.matches++;
      if (!match.winner) results.unfinished++;
      else if (match.winner === (swapped ? "B" : "A")) results.wins++;
      else results.losses++;
    }
  }
  return { ...results, winRate: results.wins / results.matches, meanDifferential: results.differential / results.hands };
}
