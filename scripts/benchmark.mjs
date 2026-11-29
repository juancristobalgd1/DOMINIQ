import { performance } from "node:perf_hooks";
import { tournament, randomPolicy, greedyPolicy, heuristicPolicy, monteCarloPolicy, ismctsPolicy } from "../dist/src/index.js";

const pairs = Number(process.env.PAIRS ?? 5);
const samples = Number(process.env.SAMPLES ?? 128);
const seed = process.env.SEED ?? "dominiq-benchmark-v1";
const challenger = ismctsPolicy(samples);
const rows = [];
for (const [opponent, policy] of [
  ["Random", randomPolicy],
  ["Greedy", greedyPolicy],
  ["Heuristic", heuristicPolicy],
  ["Monte Carlo", monteCarloPolicy(Math.max(1, Math.floor(samples / 4)))]
]) {
  const start = performance.now();
  const result = tournament(challenger, policy, { pairs, seed, maxHands: 100 });
  const row = { opponent, ...result, elapsedMs: Math.round(performance.now() - start) };
  rows.push(row);
  console.log("BENCHMARK_RESULT " + JSON.stringify(row));
}
console.log(JSON.stringify({ seed, pairs, samples, targetScore: 200, rows }, null, 2));
