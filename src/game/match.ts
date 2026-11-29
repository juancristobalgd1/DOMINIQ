import { applyHandScore } from "./scoring.js";
import type { GameState, TeamId } from "./state.js";

export const DEFAULT_TARGET_SCORE = 200;

export type MatchStatus = "playing" | "finished";

export interface MatchState {
  readonly targetScore: number;
  readonly scores: Readonly<Record<TeamId, number>>;
  readonly status: MatchStatus;
  readonly winner: TeamId | null;
}

export function createMatch(targetScore = DEFAULT_TARGET_SCORE): MatchState {
  if (!Number.isInteger(targetScore) || targetScore <= 0) {
    throw new RangeError("Target score must be a positive integer.");
  }
  return {
    targetScore,
    scores: { A: 0, B: 0 },
    status: "playing",
    winner: null
  };
}

export function recordHandResult(match: MatchState, hand: GameState): MatchState {
  if (match.status !== "playing") throw new Error("The match is already finished.");
  if (hand.status !== "finished") throw new Error("Cannot score an unfinished hand.");

  const scores = applyHandScore(match.scores, hand);
  const winner: TeamId | null =
    scores.A >= match.targetScore ? "A" :
    scores.B >= match.targetScore ? "B" : null;

  return {
    ...match,
    scores,
    winner,
    status: winner ? "finished" : "playing"
  };
}
