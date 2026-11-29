import { hybrid, rankActions, tilePips, infer, probabilities } from "../dist/src/index.js";

self.onmessage = ({ data: { id, view, level, analyze, actions } }) => {
  try {
    const ranked = level === "greedy"
      ? actions.map(action => ({ action, score: action.type === "play" ? tilePips(action.tile) : 0 })).sort((a,b) => b.score-a.score)
      : level === "heuristic" ? rankActions(view)
      : hybrid(view, { samples: 128, adaptive: level === "adaptive" });
    const result = analyze ? { ranked, inference: infer(view), probabilities: probabilities(view) } : { action: ranked[0].action };
    self.postMessage({ id, result });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
