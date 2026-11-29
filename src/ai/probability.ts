import { HAND_SIZE, tileId, type Tile } from "../domain/tile.js";
import type { PlayerId } from "../game/state.js";
import { infer, type Observation } from "./inference.js";

export interface TileProbability {
  readonly tile: Tile;
  readonly owners: readonly [number, number, number, number];
}

/** Uniform over all deals consistent with the observed hard constraints. */
function dealModel(observation: Observation) {
  const { candidates, unknown } = infer(observation);
  const players = candidates.filter(c => c.player !== observation.player);
  const capacities = players.map(c => c.remaining);
  const allowed = unknown.map(tile => players.map(c =>
    c.tiles.some(t => tileId(t) === tileId(tile))));
  // Three hidden hands, each with at most seven tiles: 8³ capacity states.
  const radix = HAND_SIZE + 1;
  const capacityKey = (left: readonly number[]) =>
    left[0]! + radix * (left[1]! + radix * left[2]!);
  const memo = new Float64Array(radix ** 3).fill(-1);
  function count(i: number, left: number[]): number {
    if (i === unknown.length) return left.every(n => n === 0) ? 1 : 0;
    const key = capacityKey(left);
    const cached = memo[key]!;
    if (cached >= 0) return cached;
    let total = 0;
    for (let p = 0; p < players.length; p++) {
      if (!allowed[i]![p] || !left[p]) continue;
      left[p]!--;
      total += count(i + 1, left);
      left[p]!++;
    }
    memo[key] = total;
    return total;
  }
  const totalDeals = count(0, [...capacities]);
  if (!totalDeals) throw new Error("No feasible hidden deal.");
  return { players, unknown, capacities, allowed, count, totalDeals, capacityKey };
}

/** Draws a uniform feasible deal using conditional completion counts. */
export function createDealSampler(observation: Observation, random: () => number = Math.random) {
  const { players, unknown, capacities, allowed, count, totalDeals } = dealModel(observation);
  return () => {
    const hands: [Tile[], Tile[], Tile[], Tile[]] = [[], [], [], []];
    hands[observation.player].push(...observation.hand);
    const left = [...capacities];
    let completions = totalDeals;
    for (let i = 0; i < unknown.length; i++) {
      const draw = random();
      if (!(draw >= 0 && draw < 1)) throw new RangeError("Random draw must be in [0, 1).");
      let ticket = Math.floor(draw * completions);
      for (let p = 0; p < players.length; p++) {
        if (!allowed[i]![p] || !left[p]) continue;
        left[p]!--;
        const ways = count(i + 1, left);
        if (ticket < ways) {
          hands[players[p]!.player].push(unknown[i]!);
          completions = ways;
          break;
        }
        ticket -= ways;
        left[p]!++;
      }
    }
    return hands;
  };
}

export function probabilities(observation: Observation) {
  const { players, unknown, capacities, allowed, count, totalDeals, capacityKey } = dealModel(observation);
  const weights = unknown.map(() => [0, 0, 0, 0] as [number, number, number, number]);
  let frontier = new Map<number, { left: number[]; ways: number }>();
  frontier.set(capacityKey(capacities), { left: capacities, ways: 1 });
  for (let i = 0; i < unknown.length; i++) {
    const next = new Map<number, { left: number[]; ways: number }>();
    for (const { left, ways } of frontier.values()) {
      for (let p = 0; p < players.length; p++) {
        if (!allowed[i]![p] || !left[p]) continue;
        const rest = [...left];
        rest[p]!--;
        const completions = count(i + 1, rest);
        if (!completions) continue;
        const owner: PlayerId = players[p]!.player;
        weights[i]![owner] += ways * completions;
        const key = capacityKey(rest);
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
