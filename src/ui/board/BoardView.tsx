import { useState } from "react";
import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import { charge, priceOf, spent, withinBudget, type Target } from "../../bargain/prices";
import { findCastle, findClass, findHero, type Hero, type Roster } from "../../game/roster";
import { Meter } from "../leaf/Meter";
import type { Anchor } from "../leaf/Tooltip";
import { CastleColumn, type ClassGroup } from "./CastleColumn";
import type { Mark } from "./HeroTile";
import { HeroTooltip } from "./HeroTooltip";
import { StatusPanel } from "./StatusPanel";
import { toneOf } from "./tones";
import { TradeModal, type Subject } from "./TradeModal";

interface Props {
  readonly roster: Roster;
  readonly groupsOf: (castle: string) => readonly ClassGroup[];
  readonly board: Board;
  readonly phase: Phase;
  readonly opponentOnline: boolean;
  readonly hrefOf: (target: Target | null) => string;
  readonly onCopyLink: () => void;
  readonly onLock: () => void;
  readonly onUnlock: () => void;
  readonly onPrice: (target: Target, amount: number) => void;
  /** The castle or hero whose pricing dialog is open, or null. */
  readonly trading: Target | null;
  readonly onTrade: (target: Target) => void;
  readonly onCloseTrade: () => void;
  readonly onTradeMore: (target: Target) => void;
}

type PriceList = "theirs" | "mine";

interface Pointed {
  readonly hero: Hero;
  readonly anchor: Anchor;
}

const markOf = (phase: Phase, hero: Hero): Mark | null =>
  "banned" in phase && phase.banned.includes(hero.id)
    ? "banned"
    : "myPick" in phase && phase.myPick === hero.id
      ? "mine"
      : "theirPick" in phase && phase.theirPick === hero.id
        ? "theirs"
        : null;

const PointedTooltip = ({ roster, pointed }: { readonly roster: Roster; readonly pointed: Pointed }) => {
  const heroClass = findClass(roster, pointed.hero.class);
  const castle = findCastle(roster, pointed.hero.castle);
  return heroClass && castle ? (
    <HeroTooltip anchor={pointed.anchor} hero={pointed.hero} heroClass={heroClass} castle={castle} />
  ) : null;
};

const subjectOf = (roster: Roster, target: Target): Subject | null => {
  if (target.kind === "castle") {
    const castle = findCastle(roster, target.id);
    return castle ? { target, name: castle.name, brief: "Замок", picture: null, tone: toneOf(castle.id) } : null;
  }
  const hero = findHero(roster, target.id);
  const heroClass = hero && findClass(roster, hero.class);
  const castle = hero && findCastle(roster, hero.castle);
  return hero && heroClass && castle
    ? { target, name: hero.name, brief: `${heroClass.name}, ${castle.name}`, picture: hero.portrait, tone: toneOf(castle.id) }
    : null;
};

export const BoardView = ({ roster, groupsOf, board, phase, opponentOnline, hrefOf, onCopyLink, onLock, onUnlock, onPrice, trading, onTrade, onCloseTrade, onTradeMore }: Props) => {
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const subject = trading && subjectOf(roster, trading);
  const [shown, setShown] = useState<PriceList>("theirs");
  const theirPrices = "theirPrices" in phase ? phase.theirPrices : null;
  const prices = theirPrices && shown === "theirs" ? theirPrices : board.draft;
  return (
    <main className="board">
      <header className="board-head">
        <a href="#/" className="home-link">
          Olden Era: торг
        </a>
        {(phase.kind === "pricing" || phase.kind === "awaitingPrices") && (
          <Meter label="Бюджет" used={spent(board.draft, board.terms)} limit={board.terms.budget} />
        )}
        <span
          className={opponentOnline ? "presence presence-on" : "presence"}
          role="status"
          title={opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
          aria-label={opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
        />
        <button
          type="button"
          className="action"
          title="Скопировать ссылку на доску"
          aria-label="Скопировать ссылку на доску"
          onClick={onCopyLink}
        >
          🔗
        </button>
      </header>
      {phase.kind === "pricing" && (
        <button
          type="button"
          className="fab"
          title="Зафиксировать цены"
          aria-label="Зафиксировать цены"
          disabled={!withinBudget(board.draft, board.terms)}
          onClick={onLock}
        >
          ✓
        </button>
      )}
      {phase.kind === "awaitingPrices" && phase.editable && (
        <button type="button" className="fab fab-quiet" title="Изменить цены" aria-label="Изменить цены" onClick={onUnlock}>
          ✎
        </button>
      )}
      <StatusPanel roster={roster} board={board} phase={phase} />
      {theirPrices && (
        <div className="price-lists" role="group" aria-label="Чьи цены показаны">
          <button type="button" aria-pressed={shown === "theirs"} onClick={() => setShown("theirs")}>
            Во что выбор обойдётся вам
          </button>
          <button type="button" aria-pressed={shown === "mine"} onClick={() => setShown("mine")}>
            Во что выбор обойдётся сопернику
          </button>
        </div>
      )}
      <div className="castles">
        {roster.castles.map((castle) => (
          <CastleColumn
            key={castle.id}
            castle={castle}
            groups={groupsOf(castle.id)}
            castleHref={hrefOf({ kind: "castle", id: castle.id })}
            castleAmount={priceOf(prices, { kind: "castle", id: castle.id })}
            heroHref={(hero) => hrefOf({ kind: "hero", id: hero.id })}
            heroAmount={(hero) => charge(prices, hero)}
            heroMark={(hero) => markOf(phase, hero)}
            onPoint={(hero, anchor) => setPointed(anchor && { hero, anchor })}
            onOpen={
              phase.kind === "pricing"
                ? (target) => {
                    setPointed(null);
                    onTrade(target);
                  }
                : null
            }
          />
        ))}
      </div>
      {pointed && <PointedTooltip roster={roster} pointed={pointed} />}
      {subject && phase.kind === "pricing" && (
        <TradeModal
          subject={subject}
          draft={board.draft}
          terms={board.terms}
          price={priceOf(board.draft, subject.target)}
          moreHref={hrefOf(subject.target)}
          onMore={() => onTradeMore(subject.target)}
          onPrice={(amount) => onPrice(subject.target, amount)}
          onClose={onCloseTrade}
        />
      )}
    </main>
  );
};
