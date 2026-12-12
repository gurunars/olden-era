import { findCastle, findHero, type Hero, type Roster } from "../game/roster";

/** How many bans each player places before the picks. */
export interface Rules {
  readonly castleBans: number;
  /** Hero bans a player may place in each castle. */
  readonly heroBansPerCastle: number;
}

export const defaultRules: Rules = { castleBans: 1, heroBansPerCastle: 3 };

/** What one player bans: whole castles, and heroes by name. */
export interface Bans {
  readonly castles: readonly string[];
  readonly heroes: readonly string[];
}

export const noBans: Bans = { castles: [], heroes: [] };

export type Banned = { readonly kind: "castle"; readonly id: string } | { readonly kind: "hero"; readonly id: string };

const heroBansIn = (roster: Roster, bans: Bans, castle: string): number =>
  bans.heroes.filter((id) => findHero(roster, id)?.castle === castle).length;

const distinct = (ids: readonly string[]) => new Set(ids).size === ids.length;

/** Whether a list of bans keeps to the rules: real castles and heroes, none twice, no more than each limit allows. */
export const allowedBans = (roster: Roster, rules: Rules, bans: Bans): boolean =>
  distinct(bans.castles) &&
  distinct(bans.heroes) &&
  bans.castles.length <= rules.castleBans &&
  bans.castles.every((id) => findCastle(roster, id) !== undefined) &&
  bans.heroes.every((id) => findHero(roster, id) !== undefined) &&
  roster.castles.every((castle) => heroBansIn(roster, bans, castle.id) <= rules.heroBansPerCastle);

const without = (ids: readonly string[], id: string) => ids.filter((known) => known !== id);

/** The newest castle bans that fit the limit, so banning one more castle replaces the oldest. */
const newest = (ids: readonly string[], limit: number) => ids.slice(Math.max(0, ids.length - limit));

/**
 * The bans after a tap on a castle or hero: a banned one is freed; a free castle is banned, in place of the oldest
 * castle ban when the limit is reached; a free hero is banned unless its castle already has its full count.
 */
export const toggled = (roster: Roster, rules: Rules, bans: Bans, target: Banned): Bans => {
  if (target.kind === "castle") {
    if (bans.castles.includes(target.id)) return { ...bans, castles: without(bans.castles, target.id) };
    return findCastle(roster, target.id) ? { ...bans, castles: newest([...bans.castles, target.id], rules.castleBans) } : bans;
  }
  if (bans.heroes.includes(target.id)) return { ...bans, heroes: without(bans.heroes, target.id) };
  const hero = findHero(roster, target.id);
  return hero && heroBansIn(roster, bans, hero.castle) < rules.heroBansPerCastle ? { ...bans, heroes: [...bans.heroes, target.id] } : bans;
};

export const heroBansLeft = (roster: Roster, rules: Rules, bans: Bans, castle: string): number =>
  rules.heroBansPerCastle - heroBansIn(roster, bans, castle);

/** Everything out of play: both players' bans together, and a castle the opponent holds after winning a toss. */
export interface Closed {
  readonly castles: readonly string[];
  readonly heroes: readonly string[];
}

export const closedBy = (mine: Bans, theirs: Bans): Closed => ({
  castles: [...new Set([...mine.castles, ...theirs.castles])],
  heroes: [...new Set([...mine.heroes, ...theirs.heroes])],
});

export const withCastleClosed = (closed: Closed, castle: string): Closed => ({ ...closed, castles: [...closed.castles, castle] });

/** The hero, when it can still be picked: it exists, is not banned, and its castle is open. */
export const pickable = (roster: Roster, closed: Closed, id: string): Hero | undefined => {
  const hero = findHero(roster, id);
  return hero && !closed.heroes.includes(hero.id) && !closed.castles.includes(hero.castle) ? hero : undefined;
};
