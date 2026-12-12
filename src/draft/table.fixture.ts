import type { Roster } from "../game/roster";
import { defaultRules, type Banned, type Rules } from "./bans";
import { newDraft, saidInDraft, type Draft } from "./draft";
import { nextDraft, type DraftMove } from "./play";

const castles = ["temple", "hive", "grove"];

const hero = (castle: string, number: number) => ({
  id: `${castle}-${number}`,
  name: `${castle} ${number}`,
  castle,
  class: `${castle}-might`,
  startingSkills: [],
  specialty: null,
  spells: [],
  stats: { attack: 1, defence: 1, spellPower: 1, knowledge: 1 },
  army: [],
  morale: 0,
  luck: 0,
  portrait: null,
});

/** Three castles of five heroes each: temple-1 … temple-5, hive-1 …, grove-1 …. */
export const roster: Roster = {
  castles: castles.map((id) => ({ id, name: id })),
  classes: castles.map((castle) => ({ id: `${castle}-might`, name: castle, castle, kind: "might" as const, subclasses: [] })),
  heroes: castles.flatMap((castle) => [1, 2, 3, 4, 5].map((number) => hero(castle, number))),
};

/** Two players at one draft, each with their own side of it. */
export interface Table {
  readonly anna: Draft;
  readonly boris: Draft;
}

export const table = (rules: Rules = defaultRules): Table => ({ anna: newDraft(rules), boris: newDraft(rules) });

const heard = (table: Table): Table => ({
  anna: nextDraft(roster, table.anna, { kind: "hear", from: "boris", ledger: saidInDraft(table.boris) }),
  boris: nextDraft(roster, table.boris, { kind: "hear", from: "anna", ledger: saidInDraft(table.anna) }),
});

const synced = (table: Table): Table => {
  const next = heard(table);
  return JSON.stringify(next) === JSON.stringify(table) ? table : synced(next);
};

export const moved = (table: Table, who: keyof Table, ...moves: DraftMove[]): Table =>
  synced({ ...table, [who]: moves.reduce((draft, move) => nextDraft(roster, draft, move), table[who]) });

export const ban = (kind: Banned["kind"], id: string): DraftMove => ({ kind: "toggleBan", target: { kind, id } });
export const ready = (salt: string): DraftMove => ({ kind: "ready", salt });
export const pick = (hero: string, salt: string): DraftMove => ({ kind: "pick", hero, salt });

/** Both are ready: Anna banned the grove and temple-5, Boris banned the grove too and hive-5. */
export const bannedTable = (): Table => {
  const anna = moved(table(), "anna", ban("castle", "grove"), ban("hero", "temple-5"), ready("a"));
  return moved(anna, "boris", ban("castle", "grove"), ban("hero", "hive-5"), ready("b"));
};
