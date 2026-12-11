import { emptyLedger, type Ledger } from "./ledger";
import { noPrices, type Prices, type Terms } from "./prices";
import { seal } from "./seal";

export interface SaltedPick {
  readonly hero: string;
  readonly salt: string;
}

/** One player's side of a bargain: what they decided in private and what the opponent has told them. */
export interface Board {
  readonly terms: Terms;
  /** The identity of the first other player heard on this board; nobody else is listened to. */
  readonly opponent: string | null;
  readonly draft: Prices;
  /** Set while the draft is locked; it can be unlocked again until the opponent's seal is seen. */
  readonly pricesSalt: string | null;
  /** The opponent's prices seal at the moment this player's prices were opened to them; from then on neither may change. */
  readonly pricesShownFor: string | null;
  /** One pick per round; a new round starts only when both picked the same hero. */
  readonly picks: readonly SaltedPick[];
  readonly theirs: Ledger;
}

export const newBoard = (terms: Terms): Board => ({
  terms,
  opponent: null,
  draft: noPrices,
  pricesSalt: null,
  pricesShownFor: null,
  picks: [],
  theirs: emptyLedger,
});

/** What this player tells the opponent: every decision as a seal, opened only where the opponent has sealed theirs. */
export const said = (board: Board): Ledger => {
  const prices = board.pricesSalt === null ? null : { value: board.draft, salt: board.pricesSalt };
  return {
    pricesSeal: prices && seal(prices),
    sawSeal: prices && board.theirs.pricesSeal,
    prices: board.pricesShownFor === null ? null : prices,
    picks: board.picks.map((pick, round) => {
      const opened = { value: pick.hero, salt: pick.salt };
      return { seal: seal(opened), opened: board.theirs.picks[round] ? opened : null };
    }),
  };
};

/** Whether the draft can still be unlocked: the opponent has not sealed theirs where this player can see it. */
export const pricesEditable = (board: Board): boolean => board.theirs.pricesSeal === null && board.pricesShownFor === null;

/** Whether the opponent has seen this player's current prices seal, with theirs in place, so the prices can be opened to them. */
export const pricesDue = (board: Board): boolean =>
  board.pricesSalt !== null &&
  board.pricesShownFor === null &&
  board.theirs.pricesSeal !== null &&
  board.theirs.sawSeal === seal({ value: board.draft, salt: board.pricesSalt });

/** A board saved before prices could be unlocked: its prices were opened as soon as the opponent's seal arrived. */
export const upgradedBoard = (saved: Board): Board => ({
  ...saved,
  draft: { ...saved.draft, specialties: saved.draft.specialties ?? {} },
  pricesShownFor: saved.pricesShownFor ?? (saved.pricesSalt !== null ? saved.theirs.pricesSeal : null),
  theirs: { ...saved.theirs, sawSeal: saved.theirs.sawSeal ?? null },
});
