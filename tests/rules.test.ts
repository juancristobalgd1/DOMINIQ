import { describe, expect, it } from "vitest";
import { applyAction, canPass, legalPlays } from "../src/game/rules.js";
import type { GameState } from "../src/game/state.js";

const state = (overrides: Partial<GameState> = {}): GameState => ({
  hands: [
    [{ a: 1, b: 3 }],
    [{ a: 3, b: 5 }],
    [{ a: 0, b: 6 }],
    [{ a: 2, b: 4 }]
  ],
  boardEnds: [1, 5],
  playedTiles: [],
  currentPlayer: 0,
  consecutivePasses: 0,
  status: "playing",
  ...overrides
});

describe("legal actions and transitions", () => {
  it("offers a legal placement on either matching end", () => {
    expect(legalPlays(state()).map((move) => move.type === "play" && move.side)).toEqual(["left"]);
  });

  it("updates the exposed end and removes the played tile", () => {
    const next = applyAction(state(), { type: "play", tile: { a: 1, b: 3 }, side: "left" });
    expect(next.boardEnds).toEqual([3, 5]);
    expect(next.hands[0]).toHaveLength(0);
    expect(next.status).toBe("finished");
  });

  it("rejects a pass when a play is available", () => {
    expect(canPass(state())).toBe(false);
    expect(() => applyAction(state(), { type: "pass" })).toThrow("Cannot pass");
  });

  it("finishes a blocked hand after four consecutive passes", () => {
    const blocked = state({
      hands: [[{ a: 0, b: 0 }], [{ a: 1, b: 1 }], [{ a: 2, b: 2 }], [{ a: 3, b: 3 }]],
      boardEnds: [4, 5]
    });
    let current = blocked;
    for (let i = 0; i < 4; i++) current = applyAction(current, { type: "pass" });
    expect(current.status).toBe("finished");
    expect(current.consecutivePasses).toBe(4);
  });
});