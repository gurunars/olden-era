import type { Roster } from "../game/roster";
import { newBoard, said, type Board } from "./board";
import { nextBoard, type Move } from "./play";
import type { Target, Terms } from "./prices";

const hero = (id: string, castle: string, says: string) => ({
  id,
  name: id,
  castle,
  class: `${castle}-might`,
  startingSkills: [],
  specialty: { name: id, description: says, icon: null },
  spells: [],
  stats: { attack: 1, defence: 1, spellPower: 1, knowledge: 1 },
  army: [],
  morale: 0,
  luck: 0,
  portrait: null,
});

const mightClass = (castle: string) => ({
  id: `${castle}-might`,
  name: `${castle} might`,
  castle,
  kind: "might" as const,
  subclasses: [],
});

export const roster: Roster = {
  castles: [
    { id: "temple", name: "Temple" },
    { id: "hive", name: "Hive" },
  ],
  classes: [mightClass("temple"), mightClass("hive")],
  heroes: [
    hero("aeos", "temple", "Получает +10% очков движения."),
    hero("ister", "temple", "Всегда передвигается по пересечённой местности без штрафа."),
    hero("stinger", "hive", "Её удар героя наносит +40 базового урона."),
  ],
};

export const terms: Terms = { budget: 100, castleMultiplier: 3, goldCap: null };

export const castle = (id: string): Target => ({ kind: "castle", id });
export const aHero = (id: string): Target => ({ kind: "hero", id });
export const specialty = (id: string): Target => ({ kind: "specialty", id });

/** Two players at one board, each with their own side of it. */
export interface Table {
  readonly anna: Board;
  readonly boris: Board;
}

export const table = (agreed: Terms = terms): Table => ({ anna: newBoard(agreed), boris: newBoard(agreed) });

const heard = (table: Table): Table => ({
  anna: nextBoard(roster, table.anna, { kind: "hear", from: "boris", ledger: said(table.boris) }),
  boris: nextBoard(roster, table.boris, { kind: "hear", from: "anna", ledger: said(table.anna) }),
});

/** Lets the two browsers talk until neither has anything new to say. */
export const synced = (table: Table): Table => {
  const next = heard(table);
  return JSON.stringify(next) === JSON.stringify(table) ? table : synced(next);
};

export const moved = (table: Table, who: keyof Table, ...moves: Move[]): Table =>
  synced({ ...table, [who]: moves.reduce((board, move) => nextBoard(roster, board, move), table[who]) });

export const price = (target: Target, amount: number): Move => ({ kind: "price", target, amount });
export const lock = (salt: string): Move => ({ kind: "lockPrices", salt });
export const unlock: Move = { kind: "unlockPrices" };
export const reset: Move = { kind: "resetPrices" };
export const pick = (hero: string, salt: string): Move => ({ kind: "pick", hero, salt });

/** Both players have locked: Anna charges 30 for Stinger and rewards Ister with 20; Boris charges 10 for Temple and 5 for Aeos. */
export const pricedTable = (agreed: Terms = terms): Table => {
  const annaPriced = moved(table(agreed), "anna", price(aHero("stinger"), 30), price(aHero("ister"), -20), lock("a"));
  return moved(annaPriced, "boris", price(castle("temple"), 10), price(aHero("aeos"), 5), lock("b"));
};
