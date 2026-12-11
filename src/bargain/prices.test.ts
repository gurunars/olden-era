import { expect, test } from "vitest";
import { affordable, charge, noPrices, priced, spent, withinBudget } from "./prices";
import { aHero, castle, roster, specialty, terms } from "./table.fixture";

test("a castle penalty uses up the budget three times faster than the same penalty on a hero", () => {
  expect(spent(roster, priced(noPrices, aHero("aeos"), 10), terms)).toBe(10);
  expect(spent(roster, priced(noPrices, castle("temple"), 10), terms)).toBe(30);
});

test("rewards can be placed without limit because they cost no budget", () => {
  const generous = priced(priced(noPrices, aHero("aeos"), -1_000_000), castle("hive"), -1_000_000);
  expect(spent(roster, generous, terms)).toBe(0);
  expect(withinBudget(roster, generous, terms)).toBe(true);
});

test("penalties may use the whole budget and not one gold more", () => {
  expect(withinBudget(roster, priced(noPrices, aHero("aeos"), 100), terms)).toBe(true);
  expect(withinBudget(roster, priced(noPrices, aHero("aeos"), 101), terms)).toBe(false);
});

test("taking a penalty back frees the budget it used", () => {
  const penalised = priced(noPrices, castle("temple"), 30);
  expect(spent(roster, priced(penalised, castle("temple"), 0), terms)).toBe(0);
});

test("a whip step that would spend past the budget is refused, and one that fits is taken", () => {
  expect(affordable(roster, noPrices, terms, aHero("aeos"), 100)).toBe(true);
  expect(affordable(roster, noPrices, terms, aHero("aeos"), 101)).toBe(false);
  expect(affordable(roster, noPrices, terms, castle("temple"), 34)).toBe(false);
});

test("a board already over its budget can still step back toward it", () => {
  const over = priced(noPrices, aHero("aeos"), 150);
  expect(affordable(roster, over, terms, aHero("aeos"), 140)).toBe(true);
  expect(affordable(roster, over, terms, aHero("aeos"), 160)).toBe(false);
});

test("rewards are always affordable", () => {
  const full = priced(noPrices, aHero("aeos"), 100);
  expect(affordable(roster, full, terms, aHero("rhea"), -50_000)).toBe(true);
});

test("a meta penalty on a specialty kind uses the budget K times for each hero of that kind", () => {
  expect(spent(roster, priced(noPrices, specialty("logistics"), 10), terms)).toBe(60);
  expect(spent(roster, priced(noPrices, specialty("strike"), 10), terms)).toBe(30);
  expect(spent(roster, priced(noPrices, specialty("magic"), 10), terms)).toBe(0);
});

test("a hero of a penalised kind pays the meta price on top of castle and own price; others do not", () => {
  const prices = priced(priced(priced(noPrices, specialty("logistics"), 5), castle("temple"), 3), aHero("aeos"), 1);
  const [aeos, , stinger] = roster.heroes;
  expect(charge(prices, aeos!)).toBe(9);
  expect(charge(prices, stinger!)).toBe(0);
});
