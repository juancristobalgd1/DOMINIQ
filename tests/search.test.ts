import { describe, expect, it } from "vitest";
import { applyAction, createGame, legalPlays, tileId, validateGameState } from "../src/index.js";
import { observe, infer } from "../src/ai/inference.js";
import { createDealSampler } from "../src/ai/probability.js";
import { search } from "../src/ai/search.js";

describe("hidden-deal search", () => {
  it("samples feasible complete deals throughout a hand", () => {
    let state = createGame({ seed: 12 });
    while (state.status === "playing") {
      const view = observe(state, state.currentPlayer);
      const { candidates } = infer(view);
      const sample = createDealSampler(view);
      for (let i = 0; i < 4; i++) {
        const hands = sample();
        expect(hands[view.player]).toEqual(view.hand);
        expect(validateGameState({ ...state, hands })).toEqual([]);
        for (const c of candidates) {
          expect(hands[c.player]).toHaveLength(c.remaining);
          const ids = new Set(c.tiles.map(tileId));
          expect(hands[c.player].every(t => ids.has(tileId(t)))).toBe(true);
        }
      }
      state = applyAction(state, legalPlays(state)[0] ?? { type: "pass" });
    }
  });

  it("ranks legal actions reproducibly and completes a hand", () => {
    let state = createGame({ seed: 9 });
    while (state.status === "playing") {
      const view = observe(state, state.currentPlayer);
      const options = { samples: 4, random: () => 0.5 };
      const ranked = search(view, options);
      expect(search(view, options)).toEqual(ranked);
      expect(ranked.every(r => Number.isFinite(r.score))).toBe(true);
      const action = ranked[0]!.action;
      expect(legalPlays(state).length ? legalPlays(state) : [{ type: "pass" }]).toContainEqual(action);
      state = applyAction(state, action);
    }
    expect(validateGameState(state)).toEqual([]);
  });
});
