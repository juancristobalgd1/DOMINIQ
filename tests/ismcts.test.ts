import { describe, expect, it } from "vitest";
import { createGame, createRandom, applyAction, legalPlays } from "../src/index.js";
import { observe } from "../src/ai/inference.js";
import { ismcts } from "../src/ai/ismcts.js";

describe("ISMCTS", () => {
  it("allocates every simulation to a legal root action", () => {
    const state = createGame({ seed: 12 });
    const view = observe(state, state.currentPlayer);
    const run = () => ismcts(view, { samples: 64, random: createRandom(7) });
    const result = run();
    expect(result).toEqual(run());
    expect(result.reduce((sum, r) => sum + r.visits, 0)).toBe(64);
    for (const row of result) {
      expect(legalPlays(state)).toContainEqual(row.action);
      expect(Number.isFinite(row.score)).toBe(true);
    }
  });
  it("plays a complete hand using only public observations", () => {
    let state = createGame({ seed: 18 });
    const random = createRandom(23);
    while (state.status === "playing") {
      const result = ismcts(observe(state, state.currentPlayer), { samples: 16, random });
      state = applyAction(state, result[0]!.action);
    }
    expect(state.status).toBe("finished");
  });
});
