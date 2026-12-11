import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import type { Target } from "../../bargain/prices";
import type { Castle, Roster } from "../../game/roster";
import type { ClassGroup } from "./CastleColumn";
import { PriceSection } from "./PriceSection";
import { toneOf } from "./tones";

interface Props {
  readonly roster: Roster;
  readonly castle: Castle;
  readonly groups: readonly ClassGroup[];
  readonly board: Board;
  readonly phase: Phase;
  readonly boardHref: string;
  /** Leaves the page for the board. */
  readonly onBack: () => void;
  readonly heroHref: (hero: string) => string;
  readonly onPrice: (target: Target, amount: number) => void;
}

export const CastlePage = ({ roster, castle, groups, board, phase, boardHref, onBack, heroHref, onPrice }: Props) => (
  <main className="page" style={{ "--tone": toneOf(castle.id) } as React.CSSProperties}>
    <a
      href={boardHref}
      onClick={(event) => {
        event.preventDefault();
        onBack();
      }}
    >
      ← К доске
    </a>
    <div className="page-main">
      <h1 className="castle-name">{castle.name}</h1>
      <PriceSection
          roster={roster}
        title="Цена замка"
        target={{ kind: "castle", id: castle.id }}
        note={`Штраф за замок расходует бюджет с множителем ×${board.terms.castleMultiplier} и действует на всех героев замка.`}
        board={board}
        phase={phase}
        onPrice={onPrice}
      />
      {groups.map(({ heroClass, heroes }) => (
        <section key={heroClass.id}>
          <h2>{heroClass.name}</h2>
          <ul className="hero-links">
            {heroes.map((hero) => (
              <li key={hero.id}>
                <a href={heroHref(hero.id)}>{hero.name}</a>
                {hero.specialty?.name && <span>: {hero.specialty.name}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </main>
);
