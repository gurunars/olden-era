import type { Hero } from "../game/roster";
import { charge, type Prices, type Terms } from "./prices";

export interface Settlement {
  /** What I pay for my pick under the opponent's prices; negative when they reward it. */
  readonly iPay: number;
  readonly theyPay: number;
  /** Positive: I owe the opponent this much. Negative: they owe me. */
  readonly net: number;
}

const capped = (amount: number, cap: number | null) =>
  cap === null ? amount : Math.max(-cap, Math.min(cap, amount));

export const settle = (terms: Terms, mine: Prices, theirs: Prices, myHero: Hero, theirHero: Hero): Settlement => {
  const iPay = charge(theirs, myHero);
  const theyPay = charge(mine, theirHero);
  return { iPay, theyPay, net: capped(iPay - theyPay, terms.goldCap) };
};
