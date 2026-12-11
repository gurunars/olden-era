import type { Hero, Roster } from "../game/roster";
import { heroesOfKind, specialtyKindOf } from "../game/specialties";

/** What one player charges the other, in gold. Positive is a penalty the other pays for playing it; negative is a reward they receive. */
export interface Prices {
  readonly castles: Readonly<Record<string, number>>;
  readonly heroes: Readonly<Record<string, number>>;
  /** Meta prices, by specialty kind: each falls on every hero whose specialty is of that kind. */
  readonly specialties: Readonly<Record<string, number>>;
}

export type Target =
  | { readonly kind: "castle"; readonly id: string }
  | { readonly kind: "hero"; readonly id: string }
  | { readonly kind: "specialty"; readonly id: string };

export interface Terms {
  /** Gold a player may spend on penalties. Rewards are free to place. */
  readonly budget: number;
  /** A castle penalty costs this many times its amount against the budget; a meta penalty this many times for each hero it hits. */
  readonly castleMultiplier: number;
  /** The gold the game hands a player at the start; nobody can owe more. Null when uncapped. */
  readonly goldCap: number | null;
}

export const defaultTerms: Terms = { budget: 200_000, castleMultiplier: 3, goldCap: null };

export const noPrices: Prices = { castles: {}, heroes: {}, specialties: {} };

const shelves = { castle: "castles", hero: "heroes", specialty: "specialties" } as const;

const shelf = (target: Target) => shelves[target.kind];

/** A board saved before meta prices has no shelf for them, which reads as none set. */
const amountsOn = (prices: Prices, target: Target): Readonly<Record<string, number>> => prices[shelf(target)] ?? {};

export const priceOf = (prices: Prices, target: Target): number => amountsOn(prices, target)[target.id] ?? 0;

const without = (amounts: Readonly<Record<string, number>>, id: string) =>
  Object.fromEntries(Object.entries(amounts).filter(([key]) => key !== id));

export const priced = (prices: Prices, target: Target, amount: number): Prices => {
  const rest = without(amountsOn(prices, target), target.id);
  return { ...prices, [shelf(target)]: amount === 0 ? rest : { ...rest, [target.id]: amount } };
};

const penalties = (amounts: Readonly<Record<string, number>>, weight: (id: string) => number = () => 1) =>
  Object.entries(amounts).reduce((sum, [id, amount]) => sum + Math.max(0, amount) * weight(id), 0);

export const spent = (roster: Roster, prices: Prices, terms: Terms): number =>
  penalties(prices.heroes) +
  terms.castleMultiplier * penalties(prices.castles) +
  terms.castleMultiplier * penalties(prices.specialties ?? {}, (kind) => heroesOfKind(roster, kind).length);

export const withinBudget = (roster: Roster, prices: Prices, terms: Terms): boolean => spent(roster, prices, terms) <= terms.budget;

const metaPrice = (prices: Prices, kind: string | null) => (kind === null ? 0 : priceOf(prices, { kind: "specialty", id: kind }));

/** What playing this hero costs under these prices: the castle's price, the hero's own, and the meta price on its specialty's kind. */
export const charge = (prices: Prices, hero: Hero): number =>
  priceOf(prices, { kind: "castle", id: hero.castle }) +
  priceOf(prices, { kind: "hero", id: hero.id }) +
  metaPrice(prices, specialtyKindOf(hero));

/** The most any one hero would cost to play under these prices. */
const dearest = (roster: Roster, prices: Prices): number => Math.max(0, ...roster.heroes.map((hero) => charge(prices, hero)));

const keepsBudget = (roster: Roster, before: Prices, after: Prices, terms: Terms) => {
  const spending = spent(roster, after, terms);
  return spending <= terms.budget || spending <= spent(roster, before, terms);
};

/** Nobody can pay more than the gold they start with, so no hero's penalty may pass it. */
const keepsCap = (roster: Roster, before: Prices, after: Prices, terms: Terms) =>
  terms.goldCap === null || dearest(roster, after) <= terms.goldCap || dearest(roster, after) <= dearest(roster, before);

/**
 * Whether a price may be set: penalties stay within the budget and no hero costs more than the starting gold, or at least
 * the price makes neither worse than it is now.
 */
export const affordable = (roster: Roster, prices: Prices, terms: Terms, target: Target, amount: number): boolean => {
  const after = priced(prices, target, amount);
  return keepsBudget(roster, prices, after, terms) && keepsCap(roster, prices, after, terms);
};
