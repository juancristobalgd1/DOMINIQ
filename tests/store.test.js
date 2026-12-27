import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openStore } from "../scripts/db.mjs";

const dirs = [];
function createStore() {
  const dir = mkdtempSync(join(tmpdir(), "dominiq-store-"));
  dirs.push(dir);
  return openStore(join(dir, "dominiq.sqlite"));
}

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});

describe("sqlite store", () => {
  it("defaults and persists the AI level", () => {
    const store = createStore();
    expect(store.readSettings()).toEqual({ level: null });
    expect(store.writeSettings({ level: "adaptive" })).toEqual({ level: "adaptive" });
    expect(store.readSettings()).toEqual({ level: "adaptive" });
    expect(() => store.writeSettings({ level: "impossible" })).toThrow(/AI level/);
    store.close();
  });

  it("round-trips a saved game and allows clearing it", () => {
    const store = createStore();
    expect(store.readSavedGame()).toEqual(null);
    const game = { match: { targetScore: 200, scores: { A: 15, B: 0 }, status: "playing", winner: null }, state: { status: "playing" }, handNumber: 2, level: "hybrid" };
    store.writeSavedGame(game);
    expect(store.readSavedGame()).toMatchObject(game);
    store.clearSavedGame();
    expect(store.readSavedGame()).toEqual(null);
    store.close();
  });

  it("keeps saved data across reopen", () => {
    const dir = mkdtempSync(join(tmpdir(), "dominiq-store-"));
    dirs.push(dir);
    const file = join(dir, "dominiq.sqlite");
    const first = openStore(file);
    first.writeSettings({ level: "greedy" });
    first.writeSavedGame({ handNumber: 3 });
    first.close();
    const second = openStore(file);
    expect(second.readSettings()).toEqual({ level: "greedy" });
    expect(second.readSavedGame()).toMatchObject({ handNumber: 3 });
    second.close();
  });

  it("records finished matches and computes stats", () => {
    const store = createStore();
    expect(store.readStats()).toEqual({ matches: 0, wins: 0, losses: 0, bestScore: 0, winRate: 0 });
    store.writeSavedGame({ handNumber: 4 });
    store.recordMatch({ winner: "A", scoreA: 205, scoreB: 130, hands: 9, level: "hybrid" });
    expect(store.readSavedGame()).toEqual(null);
    store.recordMatch({ winner: "B", scoreA: 110, scoreB: 200, hands: 8, level: "greedy" });
    store.recordMatch({ winner: "A", scoreA: 200, scoreB: 95, hands: 7, level: "adaptive" });
    expect(store.readStats()).toEqual({ matches: 3, wins: 2, losses: 1, bestScore: 205, winRate: 2 / 3 });
    store.close();
  });

  it("rejects invalid match payloads", () => {
    const store = createStore();
    expect(() => store.recordMatch({ winner: "C", scoreA: 200, scoreB: 0, hands: 5 })).toThrow(/winner/);
    expect(() => store.recordMatch({ winner: "A", scoreA: -1, scoreB: 0, hands: 5 })).toThrow(/scoreA/);
    expect(() => store.recordMatch({ winner: "A", scoreA: 200, scoreB: 0, hands: 0 })).toThrow(/hands/);
    expect(store.readStats().matches).toBe(0);
    store.close();
  });
});
