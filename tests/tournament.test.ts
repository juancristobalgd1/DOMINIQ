import { describe, expect, it } from "vitest";
import { tournament, greedyPolicy, randomPolicy, heuristicPolicy, monteCarloPolicy } from "../src/ai/tournament.js";

describe("paired tournaments", () => {
  it("balances identical deterministic policies across seats", () => {
    const result = tournament(greedyPolicy, greedyPolicy, { pairs: 3, seed: 1 });
    expect(result.matches).toBe(6);
    expect(result.wins).toBe(result.losses);
    expect(result.differential).toBe(0);
    expect(result.wins + result.losses + result.unfinished).toBe(6);
  });
  it("reproduces stochastic results from the same seed", () => {
    const options = { pairs: 2, seed: "benchmark" };
    expect(tournament(randomPolicy, heuristicPolicy, options))
      .toEqual(tournament(randomPolicy, heuristicPolicy, options));
  });
  it("supports Monte Carlo policies and bounded matches", () => {
    const result = tournament(monteCarloPolicy(2), greedyPolicy, { pairs: 1, maxHands: 2 });
    expect(result.matches).toBe(2);
    expect(result.hands).toBeLessThanOrEqual(4);
    expect(Number.isFinite(result.meanDifferential)).toBe(true);
  });
});
