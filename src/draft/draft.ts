import type { SaltedPick } from "../bargain/board";
import { seal } from "../bargain/seal";
import { noBans, type Bans, type Rules } from "./bans";
import { emptyDraftLedger, type DraftLedger } from "./ledger";

/** One player's side of a ban-and-pick draft: what they decided in private and what the opponent has told them. */
export interface Draft {
  readonly rules: Rules;
  /** The identity of the first other player heard on this draft; nobody else is listened to. */
  readonly opponent: string | null;
  readonly bans: Bans;
  /** Set once the player is ready; from then on the bans stand. */
  readonly bansSalt: string | null;
  /** The first pick, and a second only for the player who lost the toss. */
  readonly picks: readonly SaltedPick[];
  readonly theirs: DraftLedger;
}

export const newDraft = (rules: Rules): Draft => ({ rules, opponent: null, bans: noBans, bansSalt: null, picks: [], theirs: emptyDraftLedger });

/**
 * What this player tells the opponent. Bans and the first pick go out as seals and are opened only once the opponent
 * has sealed theirs. A repick after a lost toss is open at once: the pick it must avoid is already known.
 */
export const saidInDraft = (draft: Draft): DraftLedger => {
  const bans = draft.bansSalt === null ? null : { value: draft.bans, salt: draft.bansSalt };
  return {
    bansSeal: bans && seal(bans),
    bans: draft.theirs.bansSeal === null ? null : bans,
    picks: draft.picks.map((pick, round) => {
      const opened = { value: pick.hero, salt: pick.salt };
      return { seal: seal(opened), opened: round > 0 || draft.theirs.picks[round] ? opened : null };
    }),
  };
};
