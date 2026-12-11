import { useState } from "react";
import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import { charge, priceOf, type Target } from "../../bargain/prices";
import { findCastle, findClass, type Hero, type Roster } from "../../game/roster";
import type { Anchor } from "../leaf/Tooltip";
import { CastleColumn, type ClassGroup } from "./CastleColumn";
import type { Mark } from "./HeroTile";
import { HeroTooltip } from "./HeroTooltip";
import { StatusPanel } from "./StatusPanel";

interface Props {
  readonly roster: Roster;
  readonly groupsOf: (castle: string) => readonly ClassGroup[];
  readonly board: Board;
  readonly phase: Phase;
  readonly opponentOnline: boolean;
  readonly hrefOf: (target: Target | null) => string;
  readonly onCopyLink: () => void;
  readonly onLock: () => void;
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

export const BoardView = ({ roster, groupsOf, board, phase, opponentOnline, hrefOf, onCopyLink, onLock }: Props) => {
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const [shown, setShown] = useState<PriceList>("theirs");
  const theirPrices = "theirPrices" in phase ? phase.theirPrices : null;
  const prices = theirPrices && shown === "theirs" ? theirPrices : board.draft;
  // While pricing, a hero shows the price set on the hero alone; once both lists are open, the whole cost of playing them.
  const heroAmount = (hero: Hero) => (theirPrices ? charge(prices, hero) : priceOf(prices, { kind: "hero", id: hero.id }));
  return (
    <main className="board">
      <header className="board-head">
        <a href="#/" className="home-link">
          Olden Era: торг
        </a>
        <span className={opponentOnline ? "presence presence-on" : "presence"}>
          {opponentOnline ? "Соперник на связи" : "Соперник не на связи"}
        </span>
        <button type="button" className="quiet" onClick={onCopyLink}>
          Скопировать ссылку на доску
        </button>
      </header>
      <StatusPanel roster={roster} board={board} phase={phase} onLock={onLock} />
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
            heroAmount={heroAmount}
            heroMark={(hero) => markOf(phase, hero)}
            onPoint={(hero, anchor) => setPointed(anchor && { hero, anchor })}
          />
        ))}
      </div>
      {pointed && <PointedTooltip roster={roster} pointed={pointed} />}
    </main>
  );
};
