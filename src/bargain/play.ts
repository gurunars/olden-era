import { findCastle, findHero, type Roster } from "../game/roster";
import { pricesDue, pricesEditable, type Board } from "./board";
import { merged, type Ledger } from "./ledger";
import { allowedHero, phase } from "./phase";
import { specialtyKinds } from "../game/specialties";
import { affordable, noPrices, priced, withinBudget, type Target } from "./prices";

export type Move =
  | { readonly kind: "price"; readonly target: Target; readonly amount: number }
  | { readonly kind: "lockPrices"; readonly salt: string }
  | { readonly kind: "unlockPrices" }
  | { readonly kind: "resetPrices" }
  | { readonly kind: "pick"; readonly hero: string; readonly salt: string }
  | { readonly kind: "hear"; readonly from: string; readonly ledger: Ledger };

const exists = (roster: Roster, target: Target): boolean =>
  target.kind === "castle"
    ? findCastle(roster, target.id) !== undefined
    : target.kind === "hero"
      ? findHero(roster, target.id) !== undefined
      : specialtyKinds.some((kind) => kind.id === target.id);

const canPick = (roster: Roster, board: Board, hero: string): boolean => {
  const now = phase(roster, board);
  return now.kind === "picking" && allowedHero(roster, now.banned, hero) !== undefined;
};

const heard = (board: Board, from: string, ledger: Ledger): Board => {
  const updated = { ...board, opponent: from, theirs: merged(board.theirs, ledger) };
  return pricesDue(updated) ? { ...updated, pricesShownFor: updated.theirs.pricesSeal } : updated;
};

/** The board after a move. A move that is not allowed right now leaves the board as it was. */
export const nextBoard = (roster: Roster, board: Board, move: Move): Board => {
  switch (move.kind) {
    case "price":
      return board.pricesSalt === null &&
        Number.isSafeInteger(move.amount) &&
        exists(roster, move.target) &&
        affordable(roster, board.draft, board.terms, move.target, move.amount)
        ? { ...board, draft: priced(board.draft, move.target, move.amount) }
        : board;
    case "lockPrices":
      return board.pricesSalt === null && withinBudget(roster, board.draft, board.terms)
        ? { ...board, pricesSalt: move.salt }
        : board;
    case "resetPrices":
      return board.pricesSalt === null ? { ...board, draft: noPrices } : board;
    case "unlockPrices":
      return board.pricesSalt !== null && pricesEditable(board) ? { ...board, pricesSalt: null } : board;
    case "pick":
      return canPick(roster, board, move.hero)
        ? { ...board, picks: [...board.picks, { hero: move.hero, salt: move.salt }] }
        : board;
    case "hear":
      return (board.opponent ?? move.from) === move.from ? heard(board, move.from, move.ledger) : board;
  }
};
