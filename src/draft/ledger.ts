import { isOpened, isRecord, isSealedPick, isString, mergedPick, type SealedPick } from "../bargain/ledger";
import type { Opened } from "../bargain/seal";
import type { Bans } from "./bans";

/** Everything one player has told the other in a draft: a seal first, what it hides once the other has sealed too. */
export interface DraftLedger {
  readonly bansSeal: string | null;
  readonly bans: Opened<Bans> | null;
  /** One pick per round; the second round is the repick of whoever lost the toss. */
  readonly picks: readonly SealedPick[];
}

export const emptyDraftLedger: DraftLedger = { bansSeal: null, bans: null, picks: [] };

/** What was said first stands: a later ledger can add to it and never change it. */
export const mergedDraft = (known: DraftLedger, incoming: DraftLedger): DraftLedger => ({
  bansSeal: known.bansSeal ?? incoming.bansSeal,
  bans: known.bans ?? incoming.bans,
  picks: Array.from({ length: Math.max(known.picks.length, incoming.picks.length) }, (_, round) =>
    mergedPick(known.picks[round], incoming.picks[round]),
  ),
});

const isIds = (value: unknown): value is readonly string[] => Array.isArray(value) && value.every(isString);

const isBans = (value: unknown): value is Bans => isRecord(value) && isIds(value.castles) && isIds(value.heroes);

/** The draft ledger in a message from the other browser, or null when the message is not one. */
export const draftLedgerFrom = (message: unknown): DraftLedger | null =>
  isRecord(message) &&
  (message.bansSeal === null || isString(message.bansSeal)) &&
  (message.bans === null || isOpened(message.bans, isBans)) &&
  Array.isArray(message.picks) &&
  message.picks.every(isSealedPick)
    ? { bansSeal: message.bansSeal, bans: message.bans, picks: message.picks }
    : null;
