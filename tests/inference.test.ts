import { describe, expect, it } from "vitest";
import { applyAction, createGame, legalPlays, tileId } from "../src/index.js";
import { infer, observe } from "../src/ai/inference.js";

describe("public inference", () => {
  it("never excludes an actual remaining tile across deterministic games", () => {
    for (let seed = 0; seed < 32; seed++) {
      let state = createGame({ seed });
      for (;;) {
        const result = infer(observe(state, state.currentPlayer));
        expect(result.boardEnds).toEqual(state.boardEnds);
        for (const { player, remaining, tiles } of result.candidates) {
          expect(remaining).toBe(state.hands[player].length);
          const ids = new Set(tiles.map(tileId));
          for (const tile of state.hands[player]) expect(ids.has(tileId(tile))).toBe(true);
        }
        if (state.status === "finished") break;
        state = applyAction(state, legalPlays(state)[0] ?? { type: "pass" });
      }
    }
  });
});
