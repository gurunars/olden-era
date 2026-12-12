import type { ReactNode } from "react";
import type { Castle, ClassKind, Hero, HeroClass } from "../../game/roster";
import { Amount } from "../leaf/Amount";
import type { Anchor } from "../leaf/Tooltip";
import type { Target } from "../../bargain/prices";
import { HeroTile, opened, type Mark } from "./HeroTile";
import { toneOf } from "./tones";

export interface ClassGroup {
  readonly heroClass: HeroClass;
  readonly heroes: readonly Hero[];
}

interface Props {
  readonly castle: Castle;
  readonly groups: readonly ClassGroup[];
  readonly castleHref: string;
  readonly castleAmount: number;
  readonly heroHref: (hero: Hero) => string;
  readonly heroAmount: (hero: Hero) => number;
  readonly heroMark: (hero: Hero) => Mark | null;
  readonly onPoint: (hero: Hero, anchor: Anchor | null) => void;
  /** Opens a castle or hero in place instead of on its own page, when set. */
  readonly onOpen: ((target: Target) => void) | null;
  /** Buttons that set a castle's or hero's price in place, while prices are being set. */
  readonly stepperOf: ((target: Target) => ReactNode) | null;
  /** Whether the whole castle is out of play. */
  readonly closed: boolean;
}

const kinds: Readonly<Record<ClassKind, string>> = { might: "Воины", magic: "Маги" };

export const CastleColumn = ({ castle, groups, castleHref, castleAmount, heroHref, heroAmount, heroMark, onPoint, onOpen, stepperOf, closed }: Props) => (
  <section className={closed ? "castle castle-closed" : "castle"} style={{ "--tone": toneOf(castle.id) } as React.CSSProperties}>
    <div className="castle-title">
      <a href={castleHref} onClick={(event) => opened(event, onOpen && (() => onOpen({ kind: "castle", id: castle.id })))}>
        {castle.name}
      </a>
      {stepperOf ? stepperOf({ kind: "castle", id: castle.id }) : <Amount amount={castleAmount} />}
    </div>
    {groups.map(({ heroClass, heroes }) => (
      <div key={heroClass.id} className="class-group">
        <div className="class-title">
          <h3>
            {kinds[heroClass.kind]} <span>{heroClass.name}</span>
          </h3>
        </div>
        <ul className="heroes">
          {heroes.map((hero) => (
            <li key={hero.id}>
              <HeroTile
                hero={hero}
                href={heroHref(hero)}
                amount={heroAmount(hero)}
                mark={heroMark(hero)}
                onPoint={(anchor) => onPoint(hero, anchor)}
                onOpen={onOpen && (() => onOpen({ kind: "hero", id: hero.id }))}
                stepper={stepperOf && stepperOf({ kind: "hero", id: hero.id })}
              />
            </li>
          ))}
        </ul>
      </div>
    ))}
  </section>
);
