import { describe, expect, it } from "vitest";
import { applyAction, canPass, createGame, legalPlays, replayEvents } from "../src/index.js";

describe("replayEvents", () => {
  it("reconstructs complete hands across deterministic seeds", () => {
    for (let seed = 0; seed < 32; seed++) {
      const options = { seed };
      let state = createGame(options);
      while (state.status === "playing") {
        state = applyAction(state, legalPlays(state)[0] ?? { type: "pass" });
      }
      expect(replayEvents(options, state.events ?? [])).toEqual(state);
    }
  });

  it("rejects out-of-turn events and illegal passes", () => {
    const options = { seed: 1 };
    expect(() => replayEvents(options, [{ type: "pass", player: 1 }])).toThrow();
    expect(canPass(createGame(options))).toBe(false);
    expect(() => replayEvents(options, [{ type: "pass", player: 0 }])).toThrow();
  });
});
