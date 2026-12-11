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
import type { Steps } from "../history";
import { BoardView } from "./BoardView";
import { CastlePage } from "./CastlePage";
import { HeroPage } from "./HeroPage";
import "./board.css";

interface Props {
  readonly link: BoardLink;
  readonly roster: Roster;
  readonly store: BoardStore;
  readonly steps: Steps;
}

const Session = ({ link, roster, store, steps, saved }: Props & { readonly saved: Board }) => {
  const [board, play] = useReducer((current: Board, move: Move) => nextBoard(roster, current, move), saved);
  const [opponentOnline, setOpponentOnline] = useState(false);
  const seat = useRef<Seat | null>(null);
  const hrefOf = (target: Target | null) => boardHash({ id: link.id, terms: board.terms, open: target && { view: "page", target } });
  const tradeHrefOf = (target: Target) => boardHash({ id: link.id, terms: board.terms, open: { view: "trade", target } });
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
  const toBoard = () => steps.up(boardKey);
  const onPick = (picked: string) => {
    play({ kind: "pick", hero: picked, salt: crypto.randomUUID() });
    toBoard();
  };
  const page = link.open?.view === "page" ? link.open.target : null;
  const hero = page?.kind === "hero" ? findHero(roster, page.id) : undefined;
  const heroClass = hero && findClass(roster, hero.class);
  const castle = findCastle(roster, hero?.castle ?? (page?.kind === "castle" ? page.id : ""));

  if (hero && heroClass && castle)
    return (
      <HeroPage
        roster={roster}
        hero={hero}
        heroClass={heroClass}
        castle={castle}
        board={board}
        phase={now}
        boardHref={boardKey}
        onBack={toBoard}
        castleHref={hrefOf({ kind: "castle", id: castle.id })}
        onPrice={onPrice}
        onPick={onPick}
      />
    );
  if (castle)
    return (
      <CastlePage
        roster={roster}
        castle={castle}
        groups={groupsOf(castle.id)}
        board={board}
        phase={now}
        boardHref={boardKey}
        onBack={toBoard}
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
      trading={link.open?.view === "trade" ? link.open.target : null}
      onTrade={(target) => steps.open(tradeHrefOf(target))}
      onCloseTrade={toBoard}
      onTradeMore={(target) => steps.swap(hrefOf(target))}
      onCopyLink={() => void navigator.clipboard.writeText(`${location.origin}${location.pathname}${boardKey}`)}
      onLock={() => play({ kind: "lockPrices", salt: crypto.randomUUID() })}
      onUnlock={() => play({ kind: "unlockPrices" })}
      onReset={() => confirm("Сбросить все ваши цены, включая мета-штрафы?") && play({ kind: "resetPrices" })}
      onPrice={onPrice}
      onPick={onPick}
      meta={link.open?.view === "meta"}
      onMeta={() => steps.open(boardHash({ id: link.id, terms: board.terms, open: { view: "meta" } }))}
    />
  );
};

/** Opens the board from this browser's database, or starts it on the link's terms, and keeps it saved and in touch with the opponent. */
export const BoardScreen = ({ link, roster, store, steps }: Props) => {
  const [saved, setSaved] = useState<Board | null>(null);
  useEffect(() => {
    void store.load(link.id).then((found) => setSaved(found ? upgradedBoard(found.board) : newBoard(link.terms)));
  }, [store, link.id, link.terms]);
  return saved ? <Session link={link} roster={roster} store={store} steps={steps} saved={saved} /> : <p className="opening">Открываем доску…</p>;
};
