import { findCastle, findHero, type Roster } from "../game/roster";
import type { Board } from "./board";
import { merged, type Ledger } from "./ledger";
import { allowedHero, phase } from "./phase";
import { priced, withinBudget, type Target } from "./prices";

export type Move =
  | { readonly kind: "price"; readonly target: Target; readonly amount: number }
  | { readonly kind: "lockPrices"; readonly salt: string }
  | { readonly kind: "pick"; readonly hero: string; readonly salt: string }
  | { readonly kind: "hear"; readonly from: string; readonly ledger: Ledger };

const exists = (roster: Roster, target: Target): boolean =>
  target.kind === "castle" ? findCastle(roster, target.id) !== undefined : findHero(roster, target.id) !== undefined;

const canPick = (roster: Roster, board: Board, hero: string): boolean => {
  const now = phase(roster, board);
  return now.kind === "picking" && allowedHero(roster, now.banned, hero) !== undefined;
};

/** The board after a move. A move that is not allowed right now leaves the board as it was. */
export const nextBoard = (roster: Roster, board: Board, move: Move): Board => {
  switch (move.kind) {
    case "price":
      return board.pricesSalt === null && Number.isSafeInteger(move.amount) && exists(roster, move.target)
        ? { ...board, draft: priced(board.draft, move.target, move.amount) }
        : board;
    case "lockPrices":
      return board.pricesSalt === null && withinBudget(board.draft, board.terms)
        ? { ...board, pricesSalt: move.salt }
        : board;
    case "pick":
      return canPick(roster, board, move.hero)
        ? { ...board, picks: [...board.picks, { hero: move.hero, salt: move.salt }] }
        : board;
    case "hear":
      return (board.opponent ?? move.from) === move.from
        ? { ...board, opponent: move.from, theirs: merged(board.theirs, move.ledger) }
        : board;
  }
};
