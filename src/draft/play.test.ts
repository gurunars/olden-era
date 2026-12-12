import { expect, test } from "vitest";
import { saidInDraft } from "./draft";
import { draftPhase, type DraftPhase } from "./phase";
import { nextDraft } from "./play";
import { keepsPick } from "./toss";
import { ban, bannedTable, moved, pick, ready, roster, table, type Table } from "./table.fixture";

const phases = (table: Table) => ({ anna: draftPhase(roster, table.anna), boris: draftPhase(roster, table.boris) });

const done = (now: DraftPhase) => {
  if (now.kind !== "done") throw new Error(`expected a finished draft, got ${now.kind}`);
  return now;
};

/** A salt for Boris's pick under which Anna, picking with salt "p1", keeps or loses the toss as asked. */
const borisSalt = (annaHero: string, borisHero: string, annaKeeps: boolean) =>
  Array.from({ length: 50 }, (_, index) => `q${index}`).find(
    (salt) => keepsPick({ value: annaHero, salt: "p1" }, { value: borisHero, salt }) === annaKeeps,
  )!;

test("a player's bans stay hidden from the opponent until both are ready", () => {
  const annaReady = moved(table(), "anna", ban("temple-5"), ban("grove-1"), ready("a"));
  expect(annaReady.boris.theirs.bans).toBeNull();
  expect(phases(annaReady)).toEqual({ anna: { kind: "awaitingBans" }, boris: { kind: "banning", opponentReady: true } });

  const both = moved(annaReady, "boris", ban("hive-5"), ready("b"));
  expect(both.boris.theirs.bans?.value).toEqual({ heroes: ["temple-5", "grove-1"] });
  expect(phases(both).anna.kind).toBe("picking");
});

test("bans cannot be changed once a player is ready", () => {
  const changed = moved(table(), "anna", ban("grove-1"), ready("a"), ban("hive-1"), ready("again"));
  expect(changed.anna.bans.heroes).toEqual(["grove-1"]);
  expect(changed.anna.bansSalt).toBe("a");
});

test("the two players' bans may overlap, and together they close those heroes for both, never a whole castle", () => {
  const now = phases(bannedTable()).anna;
  expect(now).toMatchObject({ kind: "picking", closed: { castles: [], heroes: ["temple-5", "grove-1", "hive-5"] } });
});

test("a banned hero cannot be picked, while the rest of its castle can", () => {
  const tried = moved(bannedTable(), "anna", pick("grove-1", "p"), pick("hive-5", "p"), pick("temple-5", "p"));
  expect(tried.anna.picks).toEqual([]);
  expect(moved(tried, "anna", pick("grove-2", "p")).anna.picks.map((made) => made.hero)).toEqual(["grove-2"]);
});

test("a pick stays hidden until the other player has picked too", () => {
  const annaPicked = moved(bannedTable(), "anna", pick("temple-1", "p1"));
  expect(annaPicked.boris.theirs.picks[0]?.opened).toBeNull();
  expect(phases(annaPicked).boris).toMatchObject({ kind: "picking", opponentPicked: true });
});

test("picks from different castles end the draft with no toss", () => {
  const ended = moved(moved(bannedTable(), "anna", pick("temple-1", "p1")), "boris", pick("hive-1", "p2"));
  expect(done(phases(ended).anna)).toMatchObject({ myPick: "temple-1", theirPick: "hive-1", toss: null });
  expect(done(phases(ended).boris)).toMatchObject({ myPick: "hive-1", theirPick: "temple-1", toss: null });
});

test("when both pick the same castle a coin decides: the winner keeps the pick and the other must pick again", () => {
  const clash = moved(moved(bannedTable(), "anna", pick("temple-1", "p1")), "boris", pick("temple-2", borisSalt("temple-1", "temple-2", true)));
  expect(phases(clash).anna).toMatchObject({ kind: "awaitingPick", myPick: "temple-1", toss: { castle: "temple", iKeep: true } });
  expect(phases(clash).boris).toMatchObject({ kind: "picking", toss: { castle: "temple", iKeep: false } });
  expect(moved(clash, "anna", pick("hive-1", "again")).anna.picks).toHaveLength(1);
});

test("the player who lost the toss picks again from another castle, and that ends the draft", () => {
  const clash = moved(moved(bannedTable(), "anna", pick("temple-1", "p1")), "boris", pick("temple-2", borisSalt("temple-1", "temple-2", true)));
  expect(moved(clash, "boris", pick("temple-3", "r")).boris.picks).toHaveLength(1);

  const ended = moved(clash, "boris", pick("hive-2", "r"));
  expect(done(phases(ended).anna)).toMatchObject({ myPick: "temple-1", theirPick: "hive-2" });
  expect(done(phases(ended).boris)).toMatchObject({ myPick: "hive-2", theirPick: "temple-1" });
});

test("the toss can go either way: here Anna loses it and is the one to pick again", () => {
  const clash = moved(moved(bannedTable(), "anna", pick("temple-1", "p1")), "boris", pick("temple-1", borisSalt("temple-1", "temple-1", false)));
  expect(phases(clash).anna).toMatchObject({ kind: "picking", toss: { iKeep: false } });
  const ended = moved(clash, "anna", pick("hive-3", "r"));
  expect(done(phases(ended).boris)).toMatchObject({ myPick: "temple-1", theirPick: "hive-3" });
});

test("an opponent who opens bans other than those sealed, or more than allowed, breaks the draft", () => {
  const annaReady = moved(table(), "anna", ready("a"));
  const said = saidInDraft(moved(table(), "boris", ban("hive-1"), ready("b")).boris);
  const swapped = { ...said, bans: { value: { heroes: ["grove-2"] }, salt: "b" } };
  expect(draftPhase(roster, nextDraft(roster, annaReady.anna, { kind: "hear", from: "boris", ledger: swapped }))).toEqual({
    kind: "broken",
    breach: "bansDoNotMatchSeal",
  });
});

test("an opponent who picks a banned hero breaks the draft", () => {
  const annaPicked = moved(bannedTable(), "anna", pick("temple-1", "p1"));
  const cheat = { ...annaPicked.boris, picks: [{ hero: "grove-1", salt: "x" }] };
  const heard = nextDraft(roster, annaPicked.anna, { kind: "hear", from: "boris", ledger: saidInDraft(cheat) });
  expect(draftPhase(roster, heard)).toEqual({ kind: "broken", breach: "pickNotAllowed" });
});
