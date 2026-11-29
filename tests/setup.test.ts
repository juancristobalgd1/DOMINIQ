import { describe, expect, it } from "vitest";
import { allTiles, tileId } from "../src/domain/tile.js";
import { createGame, dealSignature, shuffleTiles } from "../src/game/setup.js";
import { assertValidGameState, validateGameState } from "../src/game/validation.js";

describe("deterministic game setup", () => {
  it("deals all 28 unique tiles as seven per player", () => {
    const game = createGame({ seed: "first-match" });
    expect(game.hands.map((hand) => hand.length)).toEqual([7, 7, 7, 7]);
    expect(new Set(game.hands.flat().map(tileId)).size).toBe(28);
    expect(game.playedTiles).toHaveLength(0);
    expect(validateGameState(game)).toEqual([]);
  });

  it("reproduces the same deal for the same seed", () => {
    expect(dealSignature(createGame({ seed: "stable-seed" })))
      .toBe(dealSignature(createGame({ seed: "stable-seed" })));
  });

  it("changes the deal for different seeds", () => {
    expect(dealSignature(createGame({ seed: "seed-a" })))
      .not.toBe(dealSignature(createGame({ seed: "seed-b" })));
  });

  it("shuffles without losing or duplicating tiles", () => {
    const shuffled = shuffleTiles(allTiles(), 42);
    expect(new Set(shuffled.map(tileId)).size).toBe(28);
    expect(shuffled.map(tileId).sort((a, b) => a - b))
      .toEqual(allTiles().map(tileId).sort((a, b) => a - b));
  });

  it("supports a selected starting player", () => {
    expect(createGame({ seed: 1, startingPlayer: 3 }).currentPlayer).toBe(3);
  });

  it("rejects malformed complete states", () => {
    const game = createGame({ seed: 7 });
    const broken = { ...game, hands: [game.hands[0], game.hands[1], game.hands[2], game.hands[3].slice(1)] as typeof game.hands };
    expect(validateGameState(broken).length).toBeGreaterThan(0);
    expect(() => assertValidGameState(broken)).toThrow("Invalid game state");
  });
});
