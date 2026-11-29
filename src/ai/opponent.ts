import type { Action } from "../game/rules.js";
import { tilePips } from "../domain/tile.js";
import type { GameEvent, PlayerId } from "../game/state.js";

export function profilePlayers(events: readonly GameEvent[]) {
  const profiles = ([0, 1, 2, 3] as const).map(player => ({
    player, plays: 0, passes: 0, pips: 0, doubles: 0,
    exposed: Array<number>(7).fill(0)
  }));
  let ends: [number, number] | null = null;
  for (const event of events) {
    const p = profiles[event.player]!;
    if (event.type === "pass") { p.passes++; continue; }
    const { tile, side } = event;
    p.plays++;
    p.pips += tilePips(tile);
    p.doubles += Number(tile.a === tile.b);
    if (!ends) {
      ends = [tile.a, tile.b];
      p.exposed[tile.a]!++;
      if (tile.a !== tile.b) p.exposed[tile.b]!++;
    } else {
      const i = side === "left" ? 0 : 1;
      const other = tile.a === ends[i] ? tile.b : tile.a;
      ends[i] = other;
      p.exposed[other]!++;
    }
  }
  return profiles.map(({ player, plays, passes, pips, doubles, exposed }) => ({
    player: player as PlayerId, plays, passes, doubles, exposed,
    meanPips: plays ? pips / plays : 0,
    passRate: plays + passes ? passes / (plays + passes) : 0
  }));
}

export function createPredictor(events: readonly GameEvent[]) {
  const profiles = profilePlayers(events);
  return (player: PlayerId, actions: readonly Action[], ends: readonly [number, number] | null): Action => {
    if (!actions.length) return { type: "pass" };
    const p = profiles[player]!;
    const confidence = p.plays / (p.plays + 6);
    const score = (action: Action) => {
      if (action.type === "pass") return -Infinity;
      const { tile, side } = action;
      const pip = ends?.[side === "left" ? 0 : 1];
      const exposed = tile.a === pip ? tile.b : tile.a;
      const points = tilePips(tile);
      const preference = -Math.abs(points - p.meanPips)
        + 2 * p.exposed[exposed]! / Math.max(1, p.plays)
        + Number(tile.a === tile.b) * p.doubles / Math.max(1, p.plays);
      return (1 - confidence) * points + confidence * preference;
    };
    return actions.reduce((best, action) => score(action) > score(best) ? action : best);
  };
}
