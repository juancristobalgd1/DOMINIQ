import { tilePips } from "../domain/tile.js";
import type { GameState, PlayerId, TeamId } from "./state.js";

export interface HandScore {
  readonly remainingA: number;
  readonly remainingB: number;
  /** Positive values favor team A; negative values favor team B. */
  readonly differentialA: number;
  readonly differentialB: number;
}

const TEAM_A_PLAYERS: readonly PlayerId[] = [0, 2];
const TEAM_B_PLAYERS: readonly PlayerId[] = [1, 3];

function teamPips(state: GameState, players: readonly PlayerId[]): number {
  return players.reduce<number>(
    (sum, player) => sum + state.hands[player].reduce((handSum, tile) => handSum + tilePips(tile), 0),
    0
  );
}

export function scoreHand(state: GameState): HandScore {
  const remainingA = teamPips(state, TEAM_A_PLAYERS);
  const remainingB = teamPips(state, TEAM_B_PLAYERS);
  return {
    remainingA,
    remainingB,
    differentialA: remainingB - remainingA,
    differentialB: remainingA - remainingB
  };
}

export function applyHandScore(
  scores: Readonly<Record<TeamId, number>>,
  state: GameState
): Record<TeamId, number> {
  const { differentialA, differentialB } = scoreHand(state);
  return {
    A: scores.A + differentialA,
    B: scores.B + differentialB
  };
}