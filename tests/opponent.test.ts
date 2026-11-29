import { describe, expect, it } from "vitest";
import { profilePlayers } from "../src/ai/opponent.js";

describe("player profiles", () => {
  it("records observed plays, passes and exposed numbers", () => {
    const profiles = profilePlayers([
      { type: "play", player: 0, tile: { a: 3, b: 6 }, side: "right" },
      { type: "pass", player: 1 },
      { type: "play", player: 2, tile: { a: 2, b: 6 }, side: "right" },
      { type: "play", player: 3, tile: { a: 2, b: 2 }, side: "right" }
    ]);
    expect(profiles[0]).toMatchObject({ plays: 1, meanPips: 9 });
    expect(profiles[1]).toMatchObject({ passes: 1, passRate: 1 });
    expect(profiles[2]!.exposed[2]).toBe(1);
    expect(profiles[3]!.doubles).toBe(1);
    expect(profilePlayers([]).every(p => p.passRate === 0)).toBe(true);
  });
});
