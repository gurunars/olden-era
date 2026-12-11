import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import type { Target } from "../../bargain/prices";
import type { Castle } from "../../game/roster";
import type { ClassGroup } from "./CastleColumn";
import { PriceSection } from "./PriceSection";
import { toneOf } from "./tones";

interface Props {
  readonly castle: Castle;
  readonly groups: readonly ClassGroup[];
  readonly board: Board;
  readonly phase: Phase;
  readonly boardHref: string;
  readonly heroHref: (hero: string) => string;
  readonly onPrice: (target: Target, amount: number) => void;
}

export const CastlePage = ({ castle, groups, board, phase, boardHref, heroHref, onPrice }: Props) => (
  <main className="page" style={{ "--tone": toneOf(castle.id) } as React.CSSProperties}>
    <a href={boardHref}>← К доске</a>
    <div className="page-main">
      <h1 className="castle-name">{castle.name}</h1>
      <PriceSection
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
          <p className="hint">
            Атака {heroClass.stats.attack}, защита {heroClass.stats.defence}, сила магии {heroClass.stats.spellPower}, знания{" "}
            {heroClass.stats.knowledge}
          </p>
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
