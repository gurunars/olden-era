import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import type { Target } from "../../bargain/prices";
import type { Castle, Roster, Hero, HeroClass } from "../../game/roster";
import { Portrait } from "../leaf/Portrait";
import { HeroDetails } from "./HeroDetails";
import { PriceSection } from "./PriceSection";
import { toneOf } from "./tones";

interface Props {
  readonly roster: Roster;
  readonly hero: Hero;
  readonly heroClass: HeroClass;
  readonly castle: Castle;
  readonly board: Board;
  readonly phase: Phase;
  readonly boardHref: string;
  /** Leaves the page for the board. */
  readonly onBack: () => void;
  readonly castleHref: string;
  readonly onPrice: (target: Target, amount: number) => void;
  readonly onPick: (hero: string) => void;
}

export const HeroPage = ({ roster, hero, heroClass, castle, board, phase, boardHref, onBack, castleHref, onPrice, onPick }: Props) => (
  <main className="page">
    <a
      href={boardHref}
      onClick={(event) => {
        event.preventDefault();
        onBack();
      }}
    >
      ← К доске
    </a>
    <div className="page-body">
      <div className="page-portrait">
        <Portrait src={hero.portrait} name={hero.name} tone={toneOf(castle.id)} />
      </div>
      <div className="page-main">
        <h1>{hero.name}</h1>
        <p className="page-kind">
          {heroClass.name}, <a href={castleHref}>{castle.name}</a>
        </p>
        <HeroDetails hero={hero} heroClass={heroClass} />
        <PriceSection
          roster={roster}
          title="Цена героя"
          target={{ kind: "hero", id: hero.id }}
          note={`Играя этим героем, соперник платит ещё и цену замка «${castle.name}».`}
          board={board}
          phase={phase}
          onPrice={onPrice}
        />
        {phase.kind !== "pricing" && (
          <PriceSection
          roster={roster}
            title={`Цена замка «${castle.name}»`}
            target={{ kind: "castle", id: castle.id }}
            note=""
            board={board}
            phase={phase}
            onPrice={onPrice}
          />
        )}
        {phase.kind === "picking" && (
          <button type="button" className="primary" disabled={phase.banned.includes(hero.id)} onClick={() => onPick(hero.id)}>
            {phase.banned.includes(hero.id) ? "Запрещён: вы оба выбрали этого героя" : "Играть этим героем"}
          </button>
        )}
      </div>
    </div>
  </main>
);
