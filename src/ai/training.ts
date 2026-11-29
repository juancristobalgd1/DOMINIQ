import { hybridPolicy, tournament } from "./tournament.js";

export interface TrainingOptions {
  readonly weights?: readonly number[];
  readonly incumbent?: number;
  readonly samples?: number;
  readonly pairs?: number;
  readonly maxHands?: number;
  readonly seed?: string;
}

export function trainHybrid({
  weights = [0, 0.15, 0.35, 0.5, 0.75, 1], incumbent = 0.35,
  samples = 64, pairs = 5, maxHands = 200, seed = "training-v1"
}: TrainingOptions = {}) {
  const values = [...new Set([incumbent, ...weights])];
  if (!values.every(w => Number.isFinite(w) && w >= 0 && w <= 1))
    throw new RangeError("Invalid training weights.");
  if (!Number.isSafeInteger(samples) || samples < 1) throw new RangeError("Invalid sample count.");
  const baseline = hybridPolicy(samples, incumbent);
  const evaluate = (weight: number, split: string) =>
    tournament(hybridPolicy(samples, weight), baseline, {
      pairs, maxHands, seed: JSON.stringify([seed, split])
    });
  const trials = values.map(weight => ({ weight, ...evaluate(weight, "train") }))
    .sort((a, b) => b.meanDifferential - a.meanDifferential ||
      (b.wins - b.losses) - (a.wins - a.losses));
  const candidate = trials[0]!.weight;
  const validation = evaluate(candidate, "validation");
  const promoted = candidate !== incumbent && validation.meanDifferential > 0 &&
    validation.wins > validation.losses;
  return { incumbent, candidate, selectedWeight: promoted ? candidate : incumbent,
    promoted, trials, validation };
}
