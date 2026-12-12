import type { Roster } from "../game/roster";
import { pickable, toggled, type Banned } from "./bans";
import type { Draft } from "./draft";
import { mergedDraft, type DraftLedger } from "./ledger";
import { draftPhase } from "./phase";

export type DraftMove =
  | { readonly kind: "toggleBan"; readonly target: Banned }
  | { readonly kind: "ready"; readonly salt: string }
  | { readonly kind: "pick"; readonly hero: string; readonly salt: string }
  | { readonly kind: "hear"; readonly from: string; readonly ledger: DraftLedger };

const canPick = (roster: Roster, draft: Draft, hero: string): boolean => {
  const now = draftPhase(roster, draft);
  return now.kind === "picking" && pickable(roster, now.closed, hero) !== undefined;
};

/** The draft after a move. A move that is not allowed right now leaves it as it was. */
export const nextDraft = (roster: Roster, draft: Draft, move: DraftMove): Draft => {
  switch (move.kind) {
    case "toggleBan":
      return draft.bansSalt === null ? { ...draft, bans: toggled(roster, draft.rules, draft.bans, move.target) } : draft;
    case "ready":
      return draft.bansSalt === null ? { ...draft, bansSalt: move.salt } : draft;
    case "pick":
      return canPick(roster, draft, move.hero) ? { ...draft, picks: [...draft.picks, { hero: move.hero, salt: move.salt }] } : draft;
    case "hear":
      return (draft.opponent ?? move.from) === move.from
        ? { ...draft, opponent: move.from, theirs: mergedDraft(draft.theirs, move.ledger) }
        : draft;
  }
};
