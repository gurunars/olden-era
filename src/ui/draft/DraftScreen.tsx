import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { newDraft, saidInDraft, type Draft } from "../../draft/draft";
import { draftLedgerFrom } from "../../draft/ledger";
import { draftHash, type DraftLink } from "../../draft/link";
import { draftPhase } from "../../draft/phase";
import { nextDraft, type DraftMove } from "../../draft/play";
import type { Roster } from "../../game/roster";
import { takeSeat, type Seat } from "../../net/seat";
import type { DraftStore } from "../../store/boards";
import "../board/board.css";
import type { Steps } from "../history";
import { DraftView } from "./DraftView";

interface Props {
  readonly link: DraftLink;
  readonly roster: Roster;
  readonly store: DraftStore;
  readonly steps: Steps;
}

const Session = ({ link, roster, store, steps, saved }: Props & { readonly saved: Draft }) => {
  const [draft, play] = useReducer((current: Draft, move: DraftMove) => nextDraft(roster, current, move), saved);
  const [opponentOnline, setOpponentOnline] = useState(false);
  const seat = useRef<Seat | null>(null);
  const hrefOf = (hero: string) => draftHash({ id: link.id, rules: draft.rules, open: hero === "" ? null : hero });
  const draftKey = hrefOf("");
  const ledger = useMemo(() => saidInDraft(draft), [draft]);

  useEffect(() => {
    void store.save({ id: link.id, draft, savedAt: Date.now() });
  }, [store, link.id, draft]);

  useEffect(() => {
    const taken = takeSeat(draftKey, {
      ledger: (from, message) => {
        const heard = draftLedgerFrom(message);
        if (heard) play({ kind: "hear", from, ledger: heard });
      },
      opponentOnline: setOpponentOnline,
    });
    seat.current = taken;
    return () => {
      seat.current = null;
      taken.leave();
    };
  }, [draftKey]);

  useEffect(() => {
    seat.current?.say(ledger);
  }, [draftKey, ledger]);

  const toDraft = () => steps.up(draftKey);
  return (
    <DraftView
      roster={roster}
      draft={draft}
      phase={draftPhase(roster, draft)}
      opponentOnline={opponentOnline}
      opened={link.open}
      hrefOf={hrefOf}
      onOpen={(hero) => steps.open(hrefOf(hero))}
      onClose={toDraft}
      onCopyLink={() => void navigator.clipboard.writeText(`${location.origin}${location.pathname}${draftKey}`)}
      onToggleBan={(target) => play({ kind: "toggleBan", target })}
      onReady={() => play({ kind: "ready", salt: crypto.randomUUID() })}
      onPick={(hero) => {
        play({ kind: "pick", hero, salt: crypto.randomUUID() });
        toDraft();
      }}
    />
  );
};

/** Opens the draft from this browser's database, or starts it on the link's rules, and keeps it saved and in touch with the opponent. */
export const DraftScreen = ({ link, roster, store, steps }: Props) => {
  const [saved, setSaved] = useState<Draft | null>(null);
  useEffect(() => {
    void store.load(link.id).then((found) => setSaved(found ? found.draft : newDraft(link.rules)));
  }, [store, link.id, link.rules]);
  return saved ? <Session link={link} roster={roster} store={store} steps={steps} saved={saved} /> : <p className="opening">Открываем драфт…</p>;
};
