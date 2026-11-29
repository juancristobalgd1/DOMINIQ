import { describe, expect, it } from "vitest";
import { trainHybrid } from "../src/ai/training.js";

describe("hybrid training", () => {
  it("reproduces trials and validates separately", () => {
    const options = { weights: [0, 0.35], samples: 4, pairs: 1, maxHands: 2 };
    const result = trainHybrid(options);
    expect(result).toEqual(trainHybrid(options));
    expect(result.trials).toHaveLength(2);
    expect(result.validation.matches).toBe(2);
    if (!result.promoted) expect(result.selectedWeight).toBe(result.incumbent);
  });
  it("retains an identical incumbent and rejects invalid weights", () => {
    expect(trainHybrid({ weights: [0], incumbent: 0, pairs: 1, maxHands: 1 }).promoted).toBe(false);
    expect(() => trainHybrid({ weights: [2] })).toThrow();
  });
});
