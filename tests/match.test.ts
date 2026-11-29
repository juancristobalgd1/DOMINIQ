import { describe, expect, it } from "vitest";
import { createMatch, DEFAULT_TARGET_SCORE, recordHandResult } from "../src/game/match.js";
import type { GameState } from "../src/game/state.js";

const finishedHand = (a: number, b: number): GameState => ({
  hands: [
    a ? [{ a: 0, b: a }] : [],
    b ? [{ a: 0, b }] : [],
    [],
    []
  ],
  boardEnds: null,
  playedTiles: [],
  currentPlayer: 0,
  consecutivePasses: 4,
  status: "finished"
});

describe("match scoring", () => {
  it("uses a 200-point target by default", () => {
    expect(DEFAULT_TARGET_SCORE).toBe(200);
    expect(createMatch()).toMatchObject({
      targetScore: 200,
      scores: { A: 0, B: 0 },
      status: "playing",
      winner: null
    });
  });

  it("rejects invalid targets", () => {
    expect(() => createMatch(0)).toThrow(RangeError);
    expect(() => createMatch(2.5)).toThrow(RangeError);
  });

  it("accumulates a hand differential and preserves overshoot", () => {
    const result = recordHandResult(createMatch(20), finishedHand(0, 6));
    expect(result.scores).toEqual({ A: 6, B: -6 });
    expect(result.status).toBe("playing");
  });

  it("ends the match when a team reaches or exceeds the target", () => {
    const result = recordHandResult(createMatch(20), finishedHand(0, 6));
    const next = recordHandResult(result, finishedHand(0, 6));
    const winner = recordHandResult(next, finishedHand(0, 6));
    expect(winner.scores).toEqual({ A: 18, B: -18 });
    expect(winner.status).toBe("playing");
  });

  it("rejects scoring an unfinished hand or a finished match", () => {
    const match = createMatch();
    expect(() => recordHandResult(match, {
      ...finishedHand(0, 0),
      status: "playing"
    })).toThrow("Cannot score an unfinished hand.");
    const finished = recordHandResult(createMatch(6), finishedHand(0, 6));
    expect(() => recordHandResult(finished, finishedHand(0, 1))).toThrow("already finished");
  });
});
