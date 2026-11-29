# Rules and scoring contract

## Fixed game model

- Double-six set: 28 unique tiles, values 0–6.
- Four players; seven tiles per player; no drawing.
- Teams alternate: A = players 0 and 2; B = players 1 and 3.
- A player may play a tile matching either exposed board end.
- A player may pass only when no legal placement exists.
- A hand ends immediately when a player empties their hand, or after four consecutive passes (blocked game).

## Scoring convention

Let (R_A) and (R_B) be the remaining pip totals in each team’s hands.

- Team A differential: (D_A = R_B - R_A).
- Team B differential: (D_B = -D_A).
- Accumulated scores are updated by adding each team’s differential.

This is a signed, zero-sum score convention. It deliberately does not award an automatic win merely for going out: the remaining-points difference determines the hand score at both closure and blockage.

## Open decisions before match logic

The target score is configurable but has no default yet. Match tie-break rules, target-score overshoot behavior, and whether a zero differential is a drawn hand must be confirmed before implementing match termination.

## Inference invariants

- A played tile is known and leaves the player's hand.
- A pass constrains that player's current hand against both exposed ends at that moment.
- A pass does not globally remove those pip values from the unseen tile pool.
- A sampled hidden deal is a simulation hypothesis, never information the acting player may inspect.
