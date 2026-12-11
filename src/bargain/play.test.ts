import { expect, test } from "vitest";
import { said } from "./board";
import { phase, type Phase } from "./phase";
import { nextBoard } from "./play";
import { seal } from "./seal";
import { aHero, castle, lock, moved, unlock, pick, price, pricedTable, reset, roster, specialty, synced, table, terms, type Table } from "./table.fixture";

const phases = (table: Table) => ({ anna: phase(roster, table.anna), boris: phase(roster, table.boris) });

const settled = (now: Phase) => {
  if (now.kind !== "settled") throw new Error(`expected a settled board, got ${now.kind}`);
  return now;
};

test("a player's prices stay hidden from the opponent until both have locked", () => {
  const annaLocked = moved(table(), "anna", price(aHero("stinger"), 30), lock("a"));
  expect(annaLocked.boris.theirs.prices).toBeNull();
  expect(phases(annaLocked)).toEqual({ anna: { kind: "awaitingPrices", editable: true }, boris: { kind: "pricing", opponentLocked: true } });

  const bothLocked = moved(annaLocked, "boris", lock("b"));
  expect(bothLocked.boris.theirs.prices?.value.heroes).toEqual({ stinger: 30 });
  expect(phases(bothLocked).anna.kind).toBe("picking");
  expect(phases(bothLocked).boris.kind).toBe("picking");
});

test("locked prices cannot be changed without unlocking them first", () => {
  const locked = moved(table(), "anna", price(aHero("stinger"), 30), lock("a"));
  const retried = moved(locked, "anna", price(aHero("stinger"), 0), price(castle("hive"), 5), lock("again"));
  expect(retried.anna.draft).toEqual(locked.anna.draft);
  expect(retried.anna.pricesSalt).toBe("a");
});

test("a player can unlock and change their prices until the opponent locks theirs, and the opponent gets the new ones", () => {
  const locked = moved(table(), "anna", price(aHero("stinger"), 30), lock("a"));
  const changed = moved(locked, "anna", unlock, price(aHero("stinger"), 10), lock("a2"));
  expect(phases(moved(locked, "anna", unlock))).toEqual({
    anna: { kind: "pricing", opponentLocked: false },
    boris: { kind: "pricing", opponentLocked: false },
  });

  const bothLocked = moved(changed, "boris", lock("b"));
  expect(bothLocked.boris.theirs.prices?.value.heroes).toEqual({ stinger: 10 });
  expect(phases(bothLocked).anna.kind).toBe("picking");
});

test("once the opponent has locked their prices, a player's locked prices stay as they are", () => {
  const bothLocked = moved(moved(table(), "anna", price(aHero("stinger"), 30), lock("a")), "boris", lock("b"));
  const tried = moved(bothLocked, "anna", unlock, price(aHero("stinger"), 0));
  expect(tried.anna).toEqual(bothLocked.anna);
});

test("prices locked by both at once open only after each has seen the other's final prices seal", () => {
  const annaLocked = moved(table(), "anna", price(aHero("stinger"), 30), lock("a"));
  const borisLocks = nextBoard(roster, annaLocked.boris, { kind: "lockPrices", salt: "b" });
  const annaUnlocksUnaware = nextBoard(roster, annaLocked.anna, { kind: "unlockPrices" });
  const crossed = synced({ anna: annaUnlocksUnaware, boris: borisLocks });
  expect(crossed.anna.theirs.prices).toBeNull();
  expect(crossed.boris.theirs.prices).toBeNull();
  expect(phases(crossed).boris).toEqual({ kind: "awaitingPrices", editable: true });

  const relocked = moved(crossed, "anna", price(aHero("stinger"), 15), lock("a2"));
  expect(relocked.boris.theirs.prices?.value.heroes).toEqual({ stinger: 15 });
  expect(phases(relocked).anna.kind).toBe("picking");
  expect(phases(relocked).boris.kind).toBe("picking");
});

test("an opponent who changes their prices seal after the prices were opened to them is caught", () => {
  const bothLocked = pricedTable();
  const resealed = nextBoard(roster, bothLocked.anna, {
    kind: "hear",
    from: "boris",
    ledger: { ...said(bothLocked.boris), pricesSeal: "another" },
  });
  expect(phase(roster, resealed)).toEqual({ kind: "broken", breach: "pricesResealed" });
});

test("a price that would overspend the budget is refused, so it can never be locked", () => {
  const overspent = moved(table(), "anna", price(castle("hive"), 34), lock("a"));
  expect(overspent.anna.draft.castles).toEqual({});
  expect(overspent.anna.pricesSalt).toBe("a");
});

test("a penalty that would cost a hero more than the starting gold is refused", () => {
  const capped = table({ ...terms, goldCap: 10 });
  const tried = moved(capped, "anna", price(castle("temple"), 6), price(aHero("aeos"), 5));
  expect(tried.anna.draft.heroes).toEqual({});
  expect(moved(tried, "anna", price(aHero("aeos"), 4)).anna.draft.heroes).toEqual({ aeos: 4 });
});

test("nobody can pick before both sets of prices are open", () => {
  const early = moved(table(), "anna", pick("aeos", "p"));
  expect(early.anna.picks).toEqual([]);
});

test("a pick stays hidden until the other player has picked too", () => {
  const annaPicked = moved(pricedTable(), "anna", pick("aeos", "p1"));
  expect(annaPicked.boris.theirs.picks[0]?.opened).toBeNull();
  expect(phases(annaPicked).anna).toMatchObject({ kind: "awaitingPick", myPick: "aeos" });
  expect(phases(annaPicked).boris).toMatchObject({ kind: "picking", opponentPicked: true });
});

test("each player pays the opponent's price for the castle and the hero they picked, and both see the same debt", () => {
  const done = moved(moved(pricedTable(), "anna", pick("aeos", "p1")), "boris", pick("stinger", "p2"));
  const anna = settled(phases(done).anna);
  const boris = settled(phases(done).boris);
  expect(anna.settlement).toEqual({ iPay: 15, theyPay: 30, net: -15 });
  expect(boris.settlement).toEqual({ iPay: 30, theyPay: 15, net: 15 });
  expect(anna.theirPick).toBe("stinger");
});

test("a player who takes a rewarded pick is paid for it", () => {
  const done = moved(moved(pricedTable(), "boris", pick("ister", "p1")), "anna", pick("stinger", "p2"));
  expect(settled(phases(done).boris).settlement).toEqual({ iPay: -20, theyPay: 0, net: -20 });
  expect(settled(phases(done).anna).settlement.net).toBe(20);
});

test("nobody owes more than the gold the game starts them with, even when a penalty and a reward add up past it", () => {
  const agreed = { ...terms, goldCap: 10 };
  const annaPriced = moved(table(agreed), "anna", price(aHero("stinger"), 10), lock("a"));
  const capped = moved(annaPriced, "boris", price(aHero("aeos"), -10), lock("b"));
  const done = moved(moved(capped, "anna", pick("aeos", "p1")), "boris", pick("stinger", "p2"));
  expect(settled(phases(done).boris).settlement.net).toBe(10);
  expect(settled(phases(done).anna).settlement.net).toBe(-10);
});

test("when both pick the same hero it is banned and both pick again", () => {
  const clash = moved(moved(pricedTable(), "anna", pick("aeos", "p1")), "boris", pick("aeos", "p2"));
  expect(phases(clash).anna).toMatchObject({ kind: "picking", banned: ["aeos"], opponentPicked: false });
  expect(phases(clash).boris).toMatchObject({ kind: "picking", banned: ["aeos"] });

  const again = moved(clash, "anna", pick("aeos", "p3"));
  expect(again.anna.picks).toHaveLength(1);

  const done = moved(moved(clash, "anna", pick("ister", "p3")), "boris", pick("stinger", "p4"));
  expect(settled(phases(done).anna)).toMatchObject({ myPick: "ister", theirPick: "stinger", banned: ["aeos"] });
});

test("a hero that does not exist cannot be picked", () => {
  expect(moved(pricedTable(), "anna", pick("nobody", "p")).anna.picks).toEqual([]);
});

test("an opponent who opens different prices than they sealed is caught", () => {
  const annaLocked = moved(table(), "anna", lock("a"));
  const cheated = nextBoard(roster, annaLocked.anna, {
    kind: "hear",
    from: "boris",
    ledger: { sawSeal: null, pricesSeal: seal({ value: { castles: {}, heroes: {}, specialties: {} }, salt: "b" }), prices: { value: { castles: {}, heroes: { aeos: 90 }, specialties: {} }, salt: "b" }, picks: [] },
  });
  expect(phase(roster, cheated)).toEqual({ kind: "broken", breach: "pricesDoNotMatchSeal" });
});

test("an opponent whose opened prices overspend the budget is caught", () => {
  const greedy = { value: { castles: { temple: 90 }, heroes: {}, specialties: {} }, salt: "b" };
  const heard = nextBoard(roster, moved(table(), "anna", lock("a")).anna, {
    kind: "hear",
    from: "boris",
    ledger: { sawSeal: null, pricesSeal: seal(greedy), prices: greedy, picks: [] },
  });
  expect(phase(roster, heard)).toEqual({ kind: "broken", breach: "pricesOverBudget" });
});

test("an opponent who opens a different pick than they sealed is caught", () => {
  const annaPicked = moved(pricedTable(), "anna", pick("aeos", "p1"));
  const theirs = said(annaPicked.boris);
  const cheated = nextBoard(roster, annaPicked.anna, {
    kind: "hear",
    from: "boris",
    ledger: { ...theirs, picks: [{ seal: seal({ value: "stinger", salt: "x" }), opened: { value: "ister", salt: "x" } }] },
  });
  expect(phase(roster, cheated)).toEqual({ kind: "broken", breach: "pickDoesNotMatchSeal" });
});

test("a third browser with the link cannot speak for the opponent", () => {
  const seated = pricedTable();
  const intruded = nextBoard(roster, seated.anna, {
    kind: "hear",
    from: "carol",
    ledger: { ...said(seated.boris), picks: [{ seal: "forged", opened: null }] },
  });
  expect(intruded).toEqual(seated.anna);
});

test("a board saved in the browser mid-bargain carries on where it stopped", () => {
  const annaPicked = moved(pricedTable(), "anna", pick("aeos", "p1"));
  const reopened: Table = JSON.parse(JSON.stringify(annaPicked));
  expect(phases(reopened)).toEqual(phases(annaPicked));
  expect(settled(phases(moved(synced(reopened), "boris", pick("stinger", "p2"))).anna).settlement.net).toBe(-15);
});

test("a meta price on a specialty kind reaches the opponent and is charged to their logistics hero", () => {
  const both = moved(moved(table(), "anna", price(specialty("logistics"), 10), price(specialty("flying"), 10), lock("a")), "boris", lock("b"));
  expect(both.boris.theirs.prices?.value.specialties).toEqual({ logistics: 10 });
  const ended = moved(moved(both, "anna", pick("stinger", "s1")), "boris", pick("aeos", "s2"));
  expect(settled(phase(roster, ended.anna)).settlement.theyPay).toBe(10);
});

test("reset clears every price a player has set, castle, hero and meta alike, while they are still setting them", () => {
  const priced = moved(table(), "anna", price(aHero("stinger"), 30), price(castle("hive"), 5), price(specialty("logistics"), 2), reset);
  expect(priced.anna.draft).toEqual({ castles: {}, heroes: {}, specialties: {} });
});

test("reset does nothing to prices already locked", () => {
  const locked = moved(table(), "anna", price(aHero("stinger"), 30), lock("a"), reset);
  expect(locked.anna.draft.heroes).toEqual({ stinger: 30 });
});
