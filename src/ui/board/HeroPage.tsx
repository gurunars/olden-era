import type { Board } from "../../bargain/board";
import type { Phase } from "../../bargain/phase";
import type { Target } from "../../bargain/prices";
import type { Castle, Hero, HeroClass } from "../../game/roster";
import { Portrait } from "../leaf/Portrait";
import { HeroFacts } from "./HeroFacts";
import { PriceSection } from "./PriceSection";
import { StatLine } from "./StatLine";
import { toneOf } from "./tones";

interface Props {
  readonly hero: Hero;
  readonly heroClass: HeroClass;
  readonly castle: Castle;
  readonly board: Board;
  readonly phase: Phase;
  readonly boardHref: string;
  readonly castleHref: string;
  readonly onPrice: (target: Target, amount: number) => void;
  readonly onPick: (hero: string) => void;
}

export const HeroPage = ({ hero, heroClass, castle, board, phase, boardHref, castleHref, onPrice, onPick }: Props) => (
  <main className="page">
    <a href={boardHref}>← К доске</a>
    <div className="page-body">
      <div className="page-portrait">
        <Portrait src={hero.portrait} name={hero.name} tone={toneOf(castle.id)} />
      </div>
      <div className="page-main">
        <h1>{hero.name}</h1>
        <p className="page-kind">
          {heroClass.name}, <a href={castleHref}>{castle.name}</a>
        </p>
        <StatLine stats={heroClass.stats} spirit={hero} />
        <HeroFacts hero={hero} />
        <PriceSection
          title="Цена героя"
          target={{ kind: "hero", id: hero.id }}
          note={`Играя этим героем, соперник платит ещё и цену замка «${castle.name}».`}
          board={board}
          phase={phase}
          onPrice={onPrice}
        />
        {phase.kind !== "pricing" && (
          <PriceSection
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
        {hero.background && <p className="background">{hero.background}</p>}
      </div>
    </div>
  </main>
);
