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
  /** Set once the draft is locked; the prices are final from then on. */
  readonly pricesSalt: string | null;
  /** One pick per round; a new round starts only when both picked the same hero. */
  readonly picks: readonly SaltedPick[];
  readonly theirs: Ledger;
}

export const newBoard = (terms: Terms): Board => ({
  terms,
  opponent: null,
  draft: noPrices,
  pricesSalt: null,
  picks: [],
  theirs: emptyLedger,
});

/** What this player tells the opponent: every decision as a seal, opened only where the opponent has sealed theirs. */
export const said = (board: Board): Ledger => {
  const prices = board.pricesSalt === null ? null : { value: board.draft, salt: board.pricesSalt };
  return {
    pricesSeal: prices && seal(prices),
    prices: board.theirs.pricesSeal === null ? null : prices,
    picks: board.picks.map((pick, round) => {
      const opened = { value: pick.hero, salt: pick.salt };
      return { seal: seal(opened), opened: board.theirs.picks[round] ? opened : null };
    }),
  };
};
