import { describe, expect, it } from "vitest";
import { applyAction, createGame, createRandom, legalPlays, observe, rankActions, hybrid } from "../src/index.js";

describe("hybrid strategy", () => {
  it("preserves the heuristic when search is disabled", () => {
    const view = observe(createGame({ seed: 1 }), 0);
    expect(hybrid(view, { searchWeight: 0 })).toEqual(rankActions(view));
    expect(() => hybrid(view, { searchWeight: 2 })).toThrow();
  });
  it("completes a hand using reproducible legal actions", () => {
    let state = createGame({ seed: 8 });
    while (state.status === "playing") {
      const view = observe(state, state.currentPlayer);
      const run = () => hybrid(view, { samples: 16, random: createRandom(3) });
      const result = run();
      expect(result).toEqual(run());
      expect(result.every(r => Number.isFinite(r.score))).toBe(true);
      const action = result[0]!.action;
      expect(legalPlays(state).length ? legalPlays(state) : [{ type: "pass" }]).toContainEqual(action);
      state = applyAction(state, action);
    }
  });
});
