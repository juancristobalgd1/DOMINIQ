import { trainHybrid } from "../dist/src/index.js";
const result = trainHybrid({
  pairs: Number(process.env.PAIRS ?? 5),
  samples: Number(process.env.SAMPLES ?? 64),
  maxHands: Number(process.env.MAX_HANDS ?? 200),
  seed: process.env.SEED ?? "training-v1"
});
console.log(JSON.stringify(result, null, 2));
