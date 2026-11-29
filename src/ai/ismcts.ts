import { createPredictor } from "./opponent.js";
import { tileId } from "../domain/tile.js";
import { applyAction, legalPlays, type Action } from "../game/rules.js";
import { scoreHand } from "../game/scoring.js";
import { teamOf } from "../game/state.js";
import type { Observation } from "./inference.js";
import { createSimulationSampler, rollout, type SearchOptions } from "./search.js";

interface Node {
  visits: number;
  available: number;
  reward: number;
  children: Map<number, Node>;
}
const node = (): Node => ({ visits: 0, available: 0, reward: 0, children: new Map() });
const key = (a: Action) => a.type === "pass" ? -1 : tileId(a.tile) * 2 + Number(a.side === "right");

export function ismcts(view: Observation, { samples = 256, random = Math.random, adaptive = false }: SearchOptions = {}) {
  if (!Number.isSafeInteger(samples) || samples < 1) throw new RangeError("Invalid sample count.");
  const predict = adaptive ? createPredictor(view.events) : undefined;
  const sample = createSimulationSampler(view, random);
  const root = node();
  const team = teamOf(view.player);
  const initial = sample();
  const legal = legalPlays(initial);
  const actions: Action[] = legal.length ? legal : [{ type: "pass" }];
  for (let i = 0; i < samples; i++) {
    let state = i === 0 ? initial : sample();
    let current = root;
    const path = [root];
    while (state.status === "playing") {
      const plays = legalPlays(state);
      const options: Action[] = plays.length ? plays : [{ type: "pass" }];
      const choices = options.map(action => {
        const id = key(action);
        let child = current.children.get(id);
        if (!child) current.children.set(id, child = node());
        child.available++;
        return { action, child };
      });
      const sign = teamOf(state.currentPlayer) === team ? 1 : -1;
      const value = (n: Node) => n.visits === 0 ? Infinity :
        sign * n.reward / n.visits + Math.sqrt(2 * Math.log(n.available) / n.visits);
      const selected = choices.reduce((best, c) => value(c.child) > value(best.child) ? c : best);
      state = applyAction(state, selected.action);
      current = selected.child;
      path.push(current);
      if (!current.visits) break;
    }
    const score = scoreHand(rollout(state, predict));
    const reward = (team === "A" ? score.differentialA : score.differentialB) / 168;
    for (const n of path) { n.visits++; n.reward += reward; }
  }
  return actions.map(action => {
    const n = root.children.get(key(action));
    return { action, visits: n?.visits ?? 0, score: n?.visits ? 168 * n.reward / n.visits : 0 };
  }).sort((a, b) => b.visits - a.visits || b.score - a.score);
}
