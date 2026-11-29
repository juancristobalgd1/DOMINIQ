import { describe, expect, it } from "vitest";
import { applyAction, createGame, legalPlays } from "../src/index.js";
import { observe, infer } from "../src/ai/inference.js";
import { probabilities } from "../src/ai/probability.js";

describe("exact hidden deal probabilities", () => {
  it("counts unconstrained opening deals exactly", () => {
    const result = probabilities(observe(createGame({ seed: 1 }), 0));
    expect(result.totalDeals).toBe(399072960);
    expect(result.tiles).toHaveLength(21);
    for (const { owners } of result.tiles) {
      expect(owners[0]).toBe(0);
      for (const p of [1, 2, 3]) expect(owners[p]).toBeCloseTo(1 / 3);
    }
  });

  it("preserves player capacities and hard exclusions throughout a hand", () => {
    let state = createGame({ seed: 42 });
    for (;;) {
      const view = observe(state, state.currentPlayer);
      const { candidates } = infer(view);
      const result = probabilities(view);
      for (const { tile, owners } of result.tiles) {
        expect(owners.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
        for (const c of candidates) {
          if (c.excludedPips & ((1 << tile.a) | (1 << tile.b)))
            expect(owners[c.player]).toBe(0);
        }
      }
      for (const c of candidates) {
        const sum = result.tiles.reduce((n, t) => n + t.owners[c.player], 0);
        expect(sum).toBeCloseTo(c.player === view.player ? 0 : c.remaining);
      }
      if (state.status === "finished") break;
      state = applyAction(state, legalPlays(state)[0] ?? { type: "pass" });
    }
  });
});
