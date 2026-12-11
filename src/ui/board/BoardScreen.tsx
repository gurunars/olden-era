import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { newBoard, said, upgradedBoard, type Board } from "../../bargain/board";
import { ledgerFrom } from "../../bargain/ledger";
import { boardHash, type BoardLink } from "../../bargain/link";
import { phase } from "../../bargain/phase";
import { nextBoard, type Move } from "../../bargain/play";
import type { Target } from "../../bargain/prices";
import { classesOf, findCastle, findClass, findHero, heroesOf, type Roster } from "../../game/roster";
import { takeSeat, type Seat } from "../../net/seat";
import type { BoardStore } from "../../store/boards";
import { BoardView } from "./BoardView";
import { CastlePage } from "./CastlePage";
import { HeroPage } from "./HeroPage";
import "./board.css";

interface Props {
  readonly link: BoardLink;
  readonly roster: Roster;
  readonly store: BoardStore;
}

const Session = ({ link, roster, store, saved }: Props & { readonly saved: Board }) => {
  const [board, play] = useReducer((current: Board, move: Move) => nextBoard(roster, current, move), saved);
  const [opponentOnline, setOpponentOnline] = useState(false);
  const seat = useRef<Seat | null>(null);
  const hrefOf = (open: Target | null) => boardHash({ id: link.id, terms: board.terms, open });
  const boardKey = hrefOf(null);
  const ledger = useMemo(() => said(board), [board]);

  useEffect(() => {
    void store.save({ id: link.id, board, savedAt: Date.now() });
  }, [store, link.id, board]);

  useEffect(() => {
    const taken = takeSeat(boardKey, {
      ledger: (from, message) => {
        const heard = ledgerFrom(message);
        if (heard) play({ kind: "hear", from, ledger: heard });
      },
      opponentOnline: setOpponentOnline,
    });
    seat.current = taken;
    return () => {
      seat.current = null;
      taken.leave();
    };
  }, [boardKey]);

  useEffect(() => {
    seat.current?.say(ledger);
  }, [boardKey, ledger]);

  const now = phase(roster, board);
  const groupsOf = (castle: string) =>
    classesOf(roster, castle).map((heroClass) => ({ heroClass, heroes: heroesOf(roster, heroClass.id) }));
  const onPrice = (target: Target, amount: number) => play({ kind: "price", target, amount });
  const hero = link.open?.kind === "hero" ? findHero(roster, link.open.id) : undefined;
  const heroClass = hero && findClass(roster, hero.class);
  const castle = findCastle(roster, hero?.castle ?? (link.open?.kind === "castle" ? link.open.id : ""));

  if (hero && heroClass && castle)
    return (
      <HeroPage
        hero={hero}
        heroClass={heroClass}
        castle={castle}
        board={board}
        phase={now}
        boardHref={boardKey}
        castleHref={hrefOf({ kind: "castle", id: castle.id })}
        onPrice={onPrice}
        onPick={(picked) => {
          play({ kind: "pick", hero: picked, salt: crypto.randomUUID() });
          location.hash = boardKey;
        }}
      />
    );
  if (castle)
    return (
      <CastlePage
        castle={castle}
        groups={groupsOf(castle.id)}
        board={board}
        phase={now}
        boardHref={boardKey}
        heroHref={(id) => hrefOf({ kind: "hero", id })}
        onPrice={onPrice}
      />
    );
  return (
    <BoardView
      roster={roster}
      groupsOf={groupsOf}
      board={board}
      phase={now}
      opponentOnline={opponentOnline}
      hrefOf={hrefOf}
      onCopyLink={() => void navigator.clipboard.writeText(`${location.origin}${location.pathname}${boardKey}`)}
      onLock={() => play({ kind: "lockPrices", salt: crypto.randomUUID() })}
      onUnlock={() => play({ kind: "unlockPrices" })}
      onPrice={onPrice}
    />
  );
};

/** Opens the board from this browser's database, or starts it on the link's terms, and keeps it saved and in touch with the opponent. */
export const BoardScreen = ({ link, roster, store }: Props) => {
  const [saved, setSaved] = useState<Board | null>(null);
  useEffect(() => {
    void store.load(link.id).then((found) => setSaved(found ? upgradedBoard(found.board) : newBoard(link.terms)));
  }, [store, link.id, link.terms]);
  return saved ? <Session link={link} roster={roster} store={store} saved={saved} /> : <p className="opening">Открываем доску…</p>;
};
