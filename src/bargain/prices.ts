import type { Hero } from "../game/roster";

/** What one player charges the other, in gold. Positive is a penalty the other pays for playing it; negative is a reward they receive. */
export interface Prices {
  readonly castles: Readonly<Record<string, number>>;
  readonly heroes: Readonly<Record<string, number>>;
}

export type Target = { readonly kind: "castle"; readonly id: string } | { readonly kind: "hero"; readonly id: string };

export interface Terms {
  /** Gold a player may spend on penalties. Rewards are free to place. */
  readonly budget: number;
  /** A castle penalty costs this many times its amount against the budget. */
  readonly castleMultiplier: number;
  /** The gold the game hands a player at the start; nobody can owe more. Null when uncapped. */
  readonly goldCap: number | null;
}

export const defaultTerms: Terms = { budget: 200_000, castleMultiplier: 3, goldCap: null };

export const noPrices: Prices = { castles: {}, heroes: {} };

const shelf = (target: Target) => (target.kind === "castle" ? "castles" : "heroes");

export const priceOf = (prices: Prices, target: Target): number => prices[shelf(target)][target.id] ?? 0;

const without = (amounts: Readonly<Record<string, number>>, id: string) =>
  Object.fromEntries(Object.entries(amounts).filter(([key]) => key !== id));

export const priced = (prices: Prices, target: Target, amount: number): Prices => {
  const rest = without(prices[shelf(target)], target.id);
  return { ...prices, [shelf(target)]: amount === 0 ? rest : { ...rest, [target.id]: amount } };
};

const penalties = (amounts: Readonly<Record<string, number>>) =>
  Object.values(amounts).reduce((sum, amount) => sum + Math.max(0, amount), 0);

export const spent = (prices: Prices, terms: Terms): number =>
  penalties(prices.heroes) + terms.castleMultiplier * penalties(prices.castles);

export const withinBudget = (prices: Prices, terms: Terms): boolean => spent(prices, terms) <= terms.budget;

/** What playing this hero costs under these prices: the castle's price plus the hero's own. */
export const charge = (prices: Prices, hero: Hero): number =>
  priceOf(prices, { kind: "castle", id: hero.castle }) + priceOf(prices, { kind: "hero", id: hero.id });

/** Whether a price may be set: it keeps penalties within the budget, or at least spends no more than now. */
export const affordable = (prices: Prices, terms: Terms, target: Target, amount: number): boolean => {
  const after = spent(priced(prices, target, amount), terms);
  return after <= terms.budget || after <= spent(prices, terms);
};
