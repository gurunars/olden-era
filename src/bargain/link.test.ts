import { expect, test } from "vitest";
import { boardHash, boardLinkFrom } from "./link";

test("the link a player shares opens the same board with the same terms for the other player", () => {
  const capped = { id: "a1b2c3d4-e5f6", terms: { budget: 200_000, castleMultiplier: 3, goldCap: 20_000 }, open: null };
  const uncapped = { id: "a1b2c3d4-e5f6", terms: { budget: 50_000, castleMultiplier: 2, goldCap: null }, open: null };
  expect(boardLinkFrom(boardHash(capped))).toEqual(capped);
  expect(boardLinkFrom(boardHash(uncapped))).toEqual(uncapped);
});

test("a hero's or a castle's page has its own address on the board", () => {
  const terms = { budget: 200_000, castleMultiplier: 3, goldCap: null };
  const hero = { id: "a1b2c3d4-e5f6", terms, open: { view: "page", target: { kind: "hero", id: "leon-sticky-fingers" } } as const };
  const castle = { id: "a1b2c3d4-e5f6", terms, open: { view: "page", target: { kind: "castle", id: "temple" } } as const };
  expect(boardLinkFrom(boardHash(hero))).toEqual(hero);
  expect(boardLinkFrom(boardHash(castle))).toEqual(castle);
});

test("the dialog for pricing a hero or castle has an address of its own, apart from its page", () => {
  const terms = { budget: 200_000, castleMultiplier: 3, goldCap: null };
  const trade = { id: "a1b2c3d4-e5f6", terms, open: { view: "trade", target: { kind: "hero", id: "aeos" } } as const };
  expect(boardHash(trade)).toContain("/trade/hero/aeos");
  expect(boardLinkFrom(boardHash(trade))).toEqual(trade);
  expect(boardLinkFrom(boardHash({ ...trade, open: { ...trade.open, view: "page" } }))?.open?.view).toBe("page");
});

test("an address that is not a board link opens no board", () => {
  expect(boardLinkFrom("")).toBeNull();
  expect(boardLinkFrom("#/board/a1b2c3d4?budget=lots&castle=3")).toBeNull();
  expect(boardLinkFrom("#/board/a1b2c3d4?budget=100")).toBeNull();
  expect(boardLinkFrom("#/board/a1b2c3d4?budget=100&castle=3&cap=-5")).toBeNull();
  expect(boardLinkFrom("#/board/a1b2c3d4/spell/fireball?budget=100&castle=3")).toBeNull();
});

test("the meta penalty dialog has its own address, so Back closes it", () => {
  const meta = { id: "a1b2c3d4-e5f6", terms: { budget: 200_000, castleMultiplier: 3, goldCap: null }, open: { view: "meta" } as const };
  expect(boardHash(meta)).toContain("/meta?");
  expect(boardLinkFrom(boardHash(meta))).toEqual(meta);
});
