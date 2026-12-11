import type { Castle, ClassKind, Hero, HeroClass } from "../../game/roster";
import { Amount } from "../leaf/Amount";
import type { Anchor } from "../leaf/Tooltip";
import type { Target } from "../../bargain/prices";
import { HeroTile, opened, type Mark } from "./HeroTile";
import { StatLine } from "./StatLine";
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
}

const kinds: Readonly<Record<ClassKind, string>> = { might: "Воины", magic: "Маги" };

export const CastleColumn = ({ castle, groups, castleHref, castleAmount, heroHref, heroAmount, heroMark, onPoint, onOpen }: Props) => (
  <section className="castle" style={{ "--tone": toneOf(castle.id) } as React.CSSProperties}>
    <a className="castle-title" href={castleHref} onClick={(event) => opened(event, onOpen && (() => onOpen({ kind: "castle", id: castle.id })))}>
      <span>{castle.name}</span>
      <Amount amount={castleAmount} />
    </a>
    {groups.map(({ heroClass, heroes }) => (
      <div key={heroClass.id} className="class-group">
        <div className="class-title">
          <h3>
            {kinds[heroClass.kind]} <span>{heroClass.name}</span>
          </h3>
          <StatLine stats={heroClass.stats} spirit={null} />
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
              />
            </li>
          ))}
        </ul>
      </div>
    ))}
  </section>
);
