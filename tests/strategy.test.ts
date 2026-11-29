import { describe, expect, it } from "vitest";
import { applyAction, createGame, legalPlays, validateGameState } from "../src/index.js";
import { chooseAction, rankActions } from "../src/ai/strategy.js";
import { observe } from "../src/ai/inference.js";

describe("team strategy", () => {
  it("completes reproducible hands with legal decisions", () => {
    for (let seed = 0; seed < 16; seed++) {
      let state = createGame({ seed });
      while (state.status === "playing") {
        const action = chooseAction(state);
        expect(chooseAction(state)).toEqual(action);
        expect(legalPlays(state).length ? legalPlays(state) : [{ type: "pass" }]).toContainEqual(action);
        state = applyAction(state, action);
      }
      expect(validateGameState(state)).toEqual([]);
    }
  });
  it("returns finite scores in descending order", () => {
    const state = createGame({ seed: 1 });
    const ranked = rankActions(observe(state, 0));
    expect(ranked).toHaveLength(7);
    expect(ranked.every(r => Number.isFinite(r.score))).toBe(true);
    expect(ranked.map(r => r.score)).toEqual(ranked.map(r => r.score).sort((a, b) => b - a));
  });
});
