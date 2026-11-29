import { describe, expect, it } from "vitest";
import { applyAction, createGame, createRandom, legalPlays, observe, ismcts, createPredictor } from "../src/index.js";

describe("adaptive simulation", () => {
  it("passes only when no action is available", () => {
    const predict = createPredictor([]);
    expect(predict(0, [], null)).toEqual({ type: "pass" });
    const actions = legalPlays(createGame({ seed: 3 }));
    expect(actions).toContainEqual(predict(0, actions, null));
  });
  it("completes a hand with legal and reproducible adaptive decisions", () => {
    let state = createGame({ seed: 17 });
    while (state.status === "playing") {
      const view = observe(state, state.currentPlayer);
      const run = () => ismcts(view, { samples: 16, adaptive: true, random: createRandom(4) });
      const ranked = run();
      expect(ranked).toEqual(run());
      state = applyAction(state, ranked[0]!.action);
    }
    expect(state.status).toBe("finished");
  });
});
