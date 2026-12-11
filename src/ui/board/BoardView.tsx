import { useState } from "react";
import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import { charge, priceOf, spent, withinBudget, type Prices, type Target } from "../../bargain/prices";
import { findCastle, findClass, findHero, type Hero, type Roster } from "../../game/roster";
import { Meter } from "../leaf/Meter";
import type { Anchor } from "../leaf/Tooltip";
import { CastleColumn, type ClassGroup } from "./CastleColumn";
import type { Mark } from "./HeroTile";
import { HeroTooltip } from "./HeroTooltip";
import { StatusPanel } from "./StatusPanel";
import { MetaDialog } from "./MetaDialog";
import { OpenedDialog } from "./OpenedDialog";
import { PriceStepper } from "./PriceStepper";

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
  readonly onPick: (hero: string) => void;
  /** Whether the meta prices dialog is open. */
  readonly meta: boolean;
  readonly onMeta: () => void;
  readonly onReset: () => void;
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

const anyPrice = (prices: Prices) => [prices.castles, prices.heroes, prices.specialties].some((shelf) => Object.keys(shelf ?? {}).length > 0);

const nameOf = (roster: Roster, target: Target) =>
  (target.kind === "hero" ? findHero(roster, target.id) : findCastle(roster, target.id))?.name ?? target.id;

export const BoardView = ({ roster, groupsOf, board, phase, opponentOnline, hrefOf, onCopyLink, onLock, onUnlock, onPrice, trading, onTrade, onCloseTrade, onTradeMore, onPick, meta, onMeta, onReset }: Props) => {
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const [shown, setShown] = useState<PriceList>("theirs");
  const theirPrices = "theirPrices" in phase ? phase.theirPrices : null;
  const prices = theirPrices && shown === "theirs" ? theirPrices : board.draft;
  return (
    <main className="board">
      <header className="board-head">
        <a href="#/" className="home-link" aria-label="Olden Era: торг, к списку досок">
          <span className="home-title">Olden Era: торг</span>
          <span className="home-icon" aria-hidden="true">
            ⌂
          </span>
        </a>
        {(phase.kind === "pricing" || phase.kind === "awaitingPrices") && (
          <Meter label="Бюджет" used={spent(roster, board.draft, board.terms)} limit={board.terms.budget} />
        )}
        <span
          className={opponentOnline ? "presence presence-on" : "presence"}
          role="status"
          title={opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
          aria-label={opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
        />
        {phase.kind === "pricing" && (
          <button
            type="button"
            className="action"
            title="Сбросить все свои цены"
            aria-label="Сбросить цены"
            disabled={!anyPrice(board.draft)}
            onClick={onReset}
          >
            ↺
          </button>
        )}
        <button type="button" className="action" title="Мета-штрафы по типу специализации" aria-label="Мета-штрафы" onClick={onMeta}>
          🎯
        </button>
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
          disabled={!withinBudget(roster, board.draft, board.terms)}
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
            onOpen={(target) => {
              setPointed(null);
              onTrade(target);
            }}
            stepperOf={
              phase.kind === "pricing"
                ? (target) => (
                    <PriceStepper roster={roster} label={`Цена: ${nameOf(roster, target)}`} target={target} draft={board.draft} terms={board.terms} steps={[1000]} onPrice={onPrice} />
                  )
                : null
            }
          />
        ))}
      </div>
      {pointed && <PointedTooltip roster={roster} pointed={pointed} />}
      {meta && <MetaDialog roster={roster} board={board} phase={phase} onPrice={onPrice} onClose={onCloseTrade} />}
      {trading && (
        <OpenedDialog
          roster={roster}
          target={trading}
          board={board}
          phase={phase}
          moreHref={hrefOf(trading)}
          onMore={() => onTradeMore(trading)}
          onPrice={onPrice}
          onPick={onPick}
          onClose={onCloseTrade}
        />
      )}
    </main>
  );
};
