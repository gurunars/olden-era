import type { Prices } from "./prices";
import type { Opened } from "./seal";

export interface SealedPick {
  readonly seal: string;
  readonly opened: Opened<string> | null;
}

/**
 * Everything one player has told the other so far. A seal comes first; what it hides follows once the other side has sealed too.
 * A prices seal may be withdrawn or replaced until its player has seen the other's seal; `sawSeal` says which one they saw,
 * and prices are opened only to a player who has seen the seal they are opened under.
 */
export interface Ledger {
  readonly pricesSeal: string | null;
  readonly sawSeal: string | null;
  readonly prices: Opened<Prices> | null;
  readonly picks: readonly SealedPick[];
}

export const emptyLedger: Ledger = { pricesSeal: null, sawSeal: null, prices: null, picks: [] };

/** The latest word on prices seals; anything opened stands as it was first said: a later ledger can add to it and never change it. */
export const merged = (known: Ledger, incoming: Ledger): Ledger => ({
  pricesSeal: incoming.pricesSeal,
  sawSeal: incoming.sawSeal,
  prices: known.prices ?? incoming.prices,
  picks: incoming.picks.length > known.picks.length
    ? incoming.picks.map((pick, round) => mergedPick(known.picks[round], pick))
    : known.picks.map((pick, round) => mergedPick(pick, incoming.picks[round])),
});

export const mergedPick = (known: SealedPick | undefined, incoming: SealedPick | undefined): SealedPick => ({
  seal: (known ?? incoming)!.seal,
  opened: known?.opened ?? incoming?.opened ?? null,
});

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isAmounts = (value: unknown): value is Record<string, number> =>
  isRecord(value) && Object.values(value).every((amount) => Number.isSafeInteger(amount));

const isPrices = (value: unknown): value is Prices =>
  isRecord(value) && isAmounts(value.castles) && isAmounts(value.heroes) && isAmounts(value.specialties);

export const isOpened = <T>(value: unknown, isValue: (inner: unknown) => inner is T): value is Opened<T> =>
  isRecord(value) && typeof value.salt === "string" && isValue(value.value);

export const isString = (value: unknown): value is string => typeof value === "string";

export const isSealedPick = (value: unknown): value is SealedPick =>
  isRecord(value) && isString(value.seal) && (value.opened === null || isOpened(value.opened, isString));

/** The ledger in a message from the other browser, or null when the message is not one. */
export const ledgerFrom = (message: unknown): Ledger | null =>
  isRecord(message) &&
  (message.pricesSeal === null || isString(message.pricesSeal)) &&
  (message.sawSeal === undefined || message.sawSeal === null || isString(message.sawSeal)) &&
  (message.prices === null || isOpened(message.prices, isPrices)) &&
  Array.isArray(message.picks) &&
  message.picks.every(isSealedPick)
    ? { pricesSeal: message.pricesSeal, sawSeal: isString(message.sawSeal) ? message.sawSeal : null, prices: message.prices, picks: message.picks }
    : null;
