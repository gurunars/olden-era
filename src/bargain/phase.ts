import { findHero, type Hero, type Roster } from "../game/roster";
import { pricesEditable, type Board } from "./board";
import { withinBudget, type Prices } from "./prices";
import { opens } from "./seal";
import { settle, type Settlement } from "./settlement";

export type Breach = "pricesResealed" | "pricesDoNotMatchSeal" | "pricesOverBudget" | "pickDoesNotMatchSeal" | "pickNotAllowed";

export type Phase =
  | { readonly kind: "pricing"; readonly opponentLocked: boolean }
  | { readonly kind: "awaitingPrices"; readonly editable: boolean }
  | { readonly kind: "picking"; readonly theirPrices: Prices; readonly banned: readonly string[]; readonly opponentPicked: boolean }
  | { readonly kind: "awaitingPick"; readonly theirPrices: Prices; readonly banned: readonly string[]; readonly myPick: string }
  | {
      readonly kind: "settled";
      readonly theirPrices: Prices;
      readonly banned: readonly string[];
      readonly myPick: string;
      readonly theirPick: string;
      readonly settlement: Settlement;
    }
  | { readonly kind: "broken"; readonly breach: Breach };

const broken = (breach: Breach): Phase => ({ kind: "broken", breach });

export const allowedHero = (roster: Roster, banned: readonly string[], id: string): Hero | undefined =>
  banned.includes(id) ? undefined : findHero(roster, id);

const round = (roster: Roster, board: Board, theirPrices: Prices, index: number, banned: readonly string[]): Phase => {
  const mine = board.picks[index];
  const their = board.theirs.picks[index];
  if (their?.opened && !opens(their.seal, their.opened)) return broken("pickDoesNotMatchSeal");
  if (!mine) return { kind: "picking", theirPrices, banned, opponentPicked: their !== undefined };
  if (!their?.opened) return { kind: "awaitingPick", theirPrices, banned, myPick: mine.hero };
  const myHero = allowedHero(roster, banned, mine.hero);
  const theirHero = allowedHero(roster, banned, their.opened.value);
  if (!myHero || !theirHero) return broken("pickNotAllowed");
  if (myHero.id === theirHero.id) return round(roster, board, theirPrices, index + 1, [...banned, myHero.id]);
  return {
    kind: "settled",
    theirPrices,
    banned,
    myPick: myHero.id,
    theirPick: theirHero.id,
    settlement: settle(board.terms, board.draft, theirPrices, myHero, theirHero),
  };
};

/** Where the bargain stands, worked out from the board alone. */
export const phase = (roster: Roster, board: Board): Phase => {
  const { pricesSeal, prices } = board.theirs;
  if (board.pricesShownFor !== null && pricesSeal !== board.pricesShownFor) return broken("pricesResealed");
  if (prices && !(pricesSeal && opens(pricesSeal, prices))) return broken("pricesDoNotMatchSeal");
  if (prices && !withinBudget(roster, prices.value, board.terms)) return broken("pricesOverBudget");
  if (board.pricesSalt === null) return { kind: "pricing", opponentLocked: pricesSeal !== null };
  if (!prices) return { kind: "awaitingPrices", editable: pricesEditable(board) };
  return round(roster, board, prices.value, 0, []);
};
