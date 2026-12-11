import { expect, test } from "vitest";
import { noPrices, priced, spent, withinBudget } from "./prices";
import { aHero, castle, terms } from "./table.fixture";

test("a castle penalty uses up the budget three times faster than the same penalty on a hero", () => {
  expect(spent(priced(noPrices, aHero("aeos"), 10), terms)).toBe(10);
  expect(spent(priced(noPrices, castle("temple"), 10), terms)).toBe(30);
});

test("rewards can be placed without limit because they cost no budget", () => {
  const generous = priced(priced(noPrices, aHero("aeos"), -1_000_000), castle("hive"), -1_000_000);
  expect(spent(generous, terms)).toBe(0);
  expect(withinBudget(generous, terms)).toBe(true);
});

test("penalties may use the whole budget and not one gold more", () => {
  expect(withinBudget(priced(noPrices, aHero("aeos"), 100), terms)).toBe(true);
  expect(withinBudget(priced(noPrices, aHero("aeos"), 101), terms)).toBe(false);
});

test("taking a penalty back frees the budget it used", () => {
  const penalised = priced(noPrices, castle("temple"), 30);
  expect(spent(priced(penalised, castle("temple"), 0), terms)).toBe(0);
});
