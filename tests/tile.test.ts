import { describe, expect, it } from "vitest";
import { allTiles, tileFromId, tileId, tilePips } from "../src/domain/tile.js";

describe("double-six tile encoding", () => {
  it("generates exactly 28 unique tiles", () => {
    const tiles = allTiles();
    expect(tiles).toHaveLength(28);
    expect(new Set(tiles.map(tileId)).size).toBe(28);
  });

  it("round-trips every tile id", () => {
    for (let id = 0; id < 28; id++) expect(tileId(tileFromId(id))).toBe(id);
  });

  it("counts doubles twice", () => {
    expect(tilePips({ a: 6, b: 6 })).toBe(12);
  });
});