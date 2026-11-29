# DOMINIQ

**Adaptive intelligence for classic double-six domino.**

DOMINIQ is an independent TypeScript engine for four-player, partnership-based double-six domino. Its goal is to reason under hidden information, infer opponents' possible hands, learn player-specific behavior, and choose actions that balance match-winning probability with point performance.

> The first milestone is correctness, not cleverness: every rule and state transition must be deterministic, testable, and reproducible before advanced AI is introduced.

## Initial ruleset

- 28 unique tiles, double-six set; each tile is dealt exactly once.
- Four players, seven tiles each; no drawing.
- Partnerships: team A = players 0 and 2; team B = players 1 and 3.
- A hand ends when a player empties their hand or the game is blocked.
- A player passes when they cannot play either exposed end.
- Hand scoring uses the difference between the teams' remaining pip totals.
- Match scoring accumulates until a configurable target is reached.

The scoring sign convention and match-ending edge cases will be made explicit in the rules module and tests before strategy code depends on them.

## Architecture

| Module | Responsibility |
| --- | --- |
| `domain` | Tiles, teams, rules and score types |
| `game` | State, legal actions, transitions and validation |
| `inference` | Hidden-hand constraints and belief state |
| `probability` | Exact combinatorics and constrained sampling |
| `opponents` | Per-player behavior models |
| `strategy` | Evaluation, search and decisions |
| `simulation` | Reproducible games, tournaments and metrics |

## Development

Requirements: Node.js 20+.

```bash
npm install
npm test
npm run typecheck
```

## Principles

- TypeScript strict mode; small, composable modules.
- No UI or framework dependency in the engine.
- Pure deterministic transitions wherever possible.
- Seeded randomness for reproducible simulations.
- Never treat hidden tiles from a sampled world as information available to the acting player.
- Update learned opponent profiles exactly once per observed event.
- Add tests before adding strategic complexity.

## Roadmap

1. Rules, tile encoding, legal moves and scoring.
2. Event history and state validation.
3. Hidden-information constraints from plays and passes.
4. Probability and valid hidden-hand sampling.
5. Opponent-specific learning.
6. Search and adaptive strategy.
7. Simulation tournaments, calibration and performance budgets.

## Status

Early foundation. The rules engine and tests are the first implementation milestone; advanced inference and learning are not yet implemented.
