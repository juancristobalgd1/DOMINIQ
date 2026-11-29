import { describe, expect, it } from "vitest";
import { applyAction, legalPlays } from "../src/game/rules.js";
import { createGame } from "../src/game/setup.js";
import { validateGameState } from "../src/game/validation.js";

describe("game event history", () => {
  it("records each play without mutating the previous state", () => {
    const initial = createGame({ seed: "history-check" });
    const action = legalPlays(initial)[0]!;
    const next = applyAction(initial, action);
    expect(initial.events).toEqual([]);
    expect(next.events).toHaveLength(1);
    expect(next.events?.[0]).toMatchObject({
      type: "play",
      player: initial.currentPlayer,
      tile: action.type === "play" ? action.tile : undefined
    });
    expect(validateGameState(next)).toEqual([]);
  });
});
