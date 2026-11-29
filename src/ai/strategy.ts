import { tileId, tilePips } from "../domain/tile.js";
import { legalPlays, type Action } from "../game/rules.js";
import { nextPlayer, type GameState, type PlayerId } from "../game/state.js";
import { infer, observe, type Observation } from "./inference.js";
import { probabilities } from "./probability.js";

export interface RankedAction {
  readonly action: Action;
  readonly score: number;
}

/** Heuristic baseline using only the player's hand and public history. */
export function rankActions(view: Observation): RankedAction[] {
  const { boardEnds } = infer(view);
  const { player, hand } = view;
  const hands: GameState["hands"] = [0, 1, 2, 3].map(p =>
    p === player ? hand : []) as unknown as GameState["hands"];
  const actions = legalPlays({
    hands, boardEnds, playedTiles: [], currentPlayer: player,
    consecutivePasses: 0, status: "playing"
  });
  if (!actions.length) return [{ action: { type: "pass" }, score: 0 }];
  const { tiles } = probabilities(view);
  const partner = ((player + 2) % 4) as PlayerId;
  const rival = nextPlayer(player);
  const otherRival = nextPlayer(partner);
  return actions.map(action => {
    if (action.type !== "play") return { action, score: 0 };
    const { tile, side } = action;
    const ends = !boardEnds ? [tile.a, tile.b] : [...boardEnds];
    if (boardEnds) {
      const i = side === "left" ? 0 : 1;
      ends[i] = tile.a === ends[i] ? tile.b : tile.a;
    }
    const matches = (t: typeof tile) => ends.includes(t.a) || ends.includes(t.b);
    const ownMobility = hand.filter(t => tileId(t) !== tileId(tile) && matches(t)).length;
    const mobility = [0, 0, 0, 0];
    for (const entry of tiles) {
      if (!matches(entry.tile)) continue;
      for (const p of [partner, rival, otherRival])
        mobility[p] = mobility[p]! + entry.owners[p];
    }
    const score = tilePips(tile) * 0.5 + ownMobility * 1.5
      + mobility[partner]! - mobility[rival]! * 1.5 - mobility[otherRival]! * 0.5;
    return { action, score };
  }).sort((a, b) => b.score - a.score);
}

export function chooseAction(state: GameState): Action {
  if (state.status !== "playing") throw new Error("Hand already finished.");
  return rankActions(observe(state, state.currentPlayer))[0]!.action;
}
