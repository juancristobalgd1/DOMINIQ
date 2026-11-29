import { tileId } from "../domain/tile.js";
import type { Action } from "../game/rules.js";
import type { Observation } from "./inference.js";
import { rankActions } from "./strategy.js";
import { ismcts } from "./ismcts.js";
import type { SearchOptions } from "./search.js";

const key = (a: Action) => a.type === "pass" ? -1 : tileId(a.tile) * 2 + Number(a.side === "right");

export interface HybridOptions extends SearchOptions {
  readonly searchWeight?: number;
}

/** Blend normalized heuristic and sampled terminal scores without exposing private hands. */
export function hybrid(view: Observation, { searchWeight = 0.35, ...options }: HybridOptions = {}) {
  if (!(searchWeight >= 0 && searchWeight <= 1)) throw new RangeError("Invalid search weight.");
  const ranked = rankActions(view);
  if (ranked.length === 1 || searchWeight === 0) return ranked;
  const tree = ismcts(view, options);
  const visited = tree.filter(r => r.visits > 0);
  const scores = new Map(visited.map(r => [key(r.action), r.score]));
  const low = Math.min(...visited.map(r => r.score));
  const high = Math.max(...visited.map(r => r.score));
  const min = ranked[ranked.length - 1]!.score;
  const max = ranked[0]!.score;
  return ranked.map(({ action, score }) => {
    const h = max === min ? 0.5 : (score - min) / (max - min);
    const estimate = scores.get(key(action));
    const s = estimate === undefined || high === low ? h : (estimate - low) / (high - low);
    return { action, score: (1 - searchWeight) * h + searchWeight * s };
  }).sort((a, b) => b.score - a.score);
}
