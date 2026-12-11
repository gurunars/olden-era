import type { Prices } from "./prices";
import type { Opened } from "./seal";

export interface SealedPick {
  readonly seal: string;
  readonly opened: Opened<string> | null;
}

/** Everything one player has told the other so far. A seal comes first; what it hides follows once the other side has sealed too. */
export interface Ledger {
  readonly pricesSeal: string | null;
  readonly prices: Opened<Prices> | null;
  readonly picks: readonly SealedPick[];
}

export const emptyLedger: Ledger = { pricesSeal: null, prices: null, picks: [] };

/** What was said first stands: a later ledger can add to an earlier one and never change it. */
export const merged = (known: Ledger, incoming: Ledger): Ledger => ({
  pricesSeal: known.pricesSeal ?? incoming.pricesSeal,
  prices: known.prices ?? incoming.prices,
  picks: incoming.picks.length > known.picks.length
    ? incoming.picks.map((pick, round) => mergedPick(known.picks[round], pick))
    : known.picks.map((pick, round) => mergedPick(pick, incoming.picks[round])),
});

const mergedPick = (known: SealedPick | undefined, incoming: SealedPick | undefined): SealedPick => ({
  seal: (known ?? incoming)!.seal,
  opened: known?.opened ?? incoming?.opened ?? null,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isAmounts = (value: unknown): value is Record<string, number> =>
  isRecord(value) && Object.values(value).every((amount) => Number.isSafeInteger(amount));

const isPrices = (value: unknown): value is Prices =>
  isRecord(value) && isAmounts(value.castles) && isAmounts(value.heroes);

const isOpened = <T>(value: unknown, isValue: (inner: unknown) => inner is T): value is Opened<T> =>
  isRecord(value) && typeof value.salt === "string" && isValue(value.value);

const isString = (value: unknown): value is string => typeof value === "string";

const isSealedPick = (value: unknown): value is SealedPick =>
  isRecord(value) && isString(value.seal) && (value.opened === null || isOpened(value.opened, isString));

/** The ledger in a message from the other browser, or null when the message is not one. */
export const ledgerFrom = (message: unknown): Ledger | null =>
  isRecord(message) &&
  (message.pricesSeal === null || isString(message.pricesSeal)) &&
  (message.prices === null || isOpened(message.prices, isPrices)) &&
  Array.isArray(message.picks) &&
  message.picks.every(isSealedPick)
    ? { pricesSeal: message.pricesSeal, prices: message.prices, picks: message.picks }
    : null;
