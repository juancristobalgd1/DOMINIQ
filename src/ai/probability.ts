import { tileId, type Tile } from "../domain/tile.js";
import type { PlayerId } from "../game/state.js";
import { infer, type Observation } from "./inference.js";

export interface TileProbability {
  readonly tile: Tile;
  readonly owners: readonly [number, number, number, number];
}

/** Uniform over all deals consistent with the observed hard constraints. */
export function probabilities(observation: Observation) {
  const { candidates, unknown } = infer(observation);
  const players = candidates.filter(c => c.player !== observation.player);
  const capacities = players.map(c => c.remaining);
  const allowed = unknown.map(tile => players.map(c =>
    c.tiles.some(t => tileId(t) === tileId(tile))));
  const memo = new Map<string, number>();
  function count(i: number, left: number[]): number {
    if (i === unknown.length) return left.every(n => n === 0) ? 1 : 0;
    const key = left.join(",");
    const cached = memo.get(key);
    if (cached !== undefined) return cached;
    let total = 0;
    for (let p = 0; p < players.length; p++) {
      if (!allowed[i]![p] || !left[p]) continue;
      left[p]!--;
      total += count(i + 1, left);
      left[p]!++;
    }
    memo.set(key, total);
    return total;
  }
  const totalDeals = count(0, [...capacities]);
  if (!totalDeals) throw new Error("No feasible hidden deal.");
  const weights = unknown.map(() => [0, 0, 0, 0] as [number, number, number, number]);
  let frontier = new Map<string, { left: number[]; ways: number }>();
  frontier.set(capacities.join(","), { left: capacities, ways: 1 });
  for (let i = 0; i < unknown.length; i++) {
    const next = new Map<string, { left: number[]; ways: number }>();
    for (const { left, ways } of frontier.values()) {
      for (let p = 0; p < players.length; p++) {
        if (!allowed[i]![p] || !left[p]) continue;
        const rest = [...left];
        rest[p]!--;
        const completions = count(i + 1, rest);
        if (!completions) continue;
        const owner: PlayerId = players[p]!.player;
        weights[i]![owner] += ways * completions;
        const key = rest.join(",");
        const previous = next.get(key);
        if (previous) previous.ways += ways;
        else next.set(key, { left: rest, ways });
      }
    }
    frontier = next;
  }
  const tiles: TileProbability[] = unknown.map((tile, i) => ({
    tile,
    owners: weights[i]!.map(n => n / totalDeals) as [number, number, number, number]
  }));
  return { totalDeals, tiles };
}
