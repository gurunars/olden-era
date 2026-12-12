import type { Roster } from "../game/roster";
import { opens, type Opened } from "../bargain/seal";
import { allowedBans, closedBy, pickable, withCastleClosed, type Closed } from "./bans";
import type { Draft } from "./draft";
import { keepsPick } from "./toss";

export type DraftBreach = "bansDoNotMatchSeal" | "bansNotAllowed" | "pickDoesNotMatchSeal" | "pickNotAllowed";

/** Both first picks fell on one castle, so a coin was tossed for it. */
export interface Toss {
  readonly castle: string;
  readonly iKeep: boolean;
  /** What each player picked before the toss. */
  readonly myFirst: string;
  readonly theirFirst: string;
}

export type DraftPhase =
  | { readonly kind: "banning"; readonly opponentReady: boolean }
  | { readonly kind: "awaitingBans" }
  | { readonly kind: "picking"; readonly closed: Closed; readonly opponentPicked: boolean; readonly toss: Toss | null }
  | { readonly kind: "awaitingPick"; readonly closed: Closed; readonly myPick: string; readonly toss: Toss | null }
  | { readonly kind: "done"; readonly closed: Closed; readonly myPick: string; readonly theirPick: string; readonly toss: Toss | null }
  | { readonly kind: "broken"; readonly breach: DraftBreach };

const broken = (breach: DraftBreach): DraftPhase => ({ kind: "broken", breach });

const opened = (pick: { readonly hero: string; readonly salt: string }): Opened<string> => ({ value: pick.hero, salt: pick.salt });

/** After the toss: the keeper waits for the other's new pick from another castle; the other makes it. */
const afterToss = (roster: Roster, draft: Draft, closed: Closed, toss: Toss): DraftPhase => {
  const narrowed = withCastleClosed(closed, toss.castle);
  if (toss.iKeep) {
    const repick = draft.theirs.picks[1];
    if (!repick?.opened) return { kind: "awaitingPick", closed, myPick: toss.myFirst, toss };
    if (!opens(repick.seal, repick.opened)) return broken("pickDoesNotMatchSeal");
    return pickable(roster, narrowed, repick.opened.value)
      ? { kind: "done", closed, myPick: toss.myFirst, theirPick: repick.opened.value, toss }
      : broken("pickNotAllowed");
  }
  const repick = draft.picks[1];
  return repick
    ? { kind: "done", closed, myPick: repick.hero, theirPick: toss.theirFirst, toss }
    : { kind: "picking", closed: narrowed, opponentPicked: true, toss };
};

const picks = (roster: Roster, draft: Draft, closed: Closed): DraftPhase => {
  const mine = draft.picks[0];
  const their = draft.theirs.picks[0];
  if (their?.opened && !opens(their.seal, their.opened)) return broken("pickDoesNotMatchSeal");
  if (!mine) return { kind: "picking", closed, opponentPicked: their !== undefined, toss: null };
  if (!their?.opened) return { kind: "awaitingPick", closed, myPick: mine.hero, toss: null };
  const myHero = pickable(roster, closed, mine.hero);
  const theirHero = pickable(roster, closed, their.opened.value);
  if (!myHero || !theirHero) return broken("pickNotAllowed");
  if (myHero.castle !== theirHero.castle) return { kind: "done", closed, myPick: myHero.id, theirPick: theirHero.id, toss: null };
  const iKeep = keepsPick(opened(mine), their.opened);
  return afterToss(roster, draft, closed, { castle: myHero.castle, iKeep, myFirst: myHero.id, theirFirst: theirHero.id });
};

/** Where the draft stands, worked out from one player's side alone. */
export const draftPhase = (roster: Roster, draft: Draft): DraftPhase => {
  const { bansSeal, bans } = draft.theirs;
  if (bans && !(bansSeal && opens(bansSeal, bans))) return broken("bansDoNotMatchSeal");
  if (bans && !allowedBans(roster, draft.rules, bans.value)) return broken("bansNotAllowed");
  if (draft.bansSalt === null) return { kind: "banning", opponentReady: bansSeal !== null };
  if (!bans) return { kind: "awaitingBans" };
  return picks(roster, draft, closedBy(draft.bans, bans.value));
};
