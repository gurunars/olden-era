import { findHero, type Hero, type Roster } from "../game/roster";

/** How many heroes each player may ban before the picks. */
export interface Rules {
  /** Hero bans a player may place in each castle. */
  readonly heroBansPerCastle: number;
}

export const defaultRules: Rules = { heroBansPerCastle: 3 };

/** What one player bans: heroes, by id. Castles are never banned. */
export interface Bans {
  readonly heroes: readonly string[];
}

export const noBans: Bans = { heroes: [] };

const heroBansIn = (roster: Roster, bans: Bans, castle: string): number =>
  bans.heroes.filter((id) => findHero(roster, id)?.castle === castle).length;

const distinct = (ids: readonly string[]) => new Set(ids).size === ids.length;

/** Whether a list of bans keeps to the rules: real heroes, none twice, no more in a castle than the limit allows. */
export const allowedBans = (roster: Roster, rules: Rules, bans: Bans): boolean =>
  distinct(bans.heroes) &&
  bans.heroes.every((id) => findHero(roster, id) !== undefined) &&
  roster.castles.every((castle) => heroBansIn(roster, bans, castle.id) <= rules.heroBansPerCastle);

const without = (ids: readonly string[], id: string) => ids.filter((known) => known !== id);

/** The bans after a tap on a hero: a banned one is freed; a free one is banned unless its castle has its full count. */
export const toggled = (roster: Roster, rules: Rules, bans: Bans, heroId: string): Bans => {
  if (bans.heroes.includes(heroId)) return { heroes: without(bans.heroes, heroId) };
  const hero = findHero(roster, heroId);
  return hero && heroBansIn(roster, bans, hero.castle) < rules.heroBansPerCastle ? { heroes: [...bans.heroes, heroId] } : bans;
};

export const heroBansLeft = (roster: Roster, rules: Rules, bans: Bans, castle: string): number =>
  rules.heroBansPerCastle - heroBansIn(roster, bans, castle);

/** Everything out of play: both players' hero bans together, and a castle the opponent holds after winning a toss. */
export interface Closed {
  readonly castles: readonly string[];
  readonly heroes: readonly string[];
}

export const closedBy = (mine: Bans, theirs: Bans): Closed => ({
  castles: [],
  heroes: [...new Set([...mine.heroes, ...theirs.heroes])],
});

export const withCastleClosed = (closed: Closed, castle: string): Closed => ({ ...closed, castles: [...closed.castles, castle] });

/** The hero, when it can still be picked: it exists, is not banned, and its castle is not held by the opponent. */
export const pickable = (roster: Roster, closed: Closed, id: string): Hero | undefined => {
  const hero = findHero(roster, id);
  return hero && !closed.heroes.includes(hero.id) && !closed.castles.includes(hero.castle) ? hero : undefined;
};
