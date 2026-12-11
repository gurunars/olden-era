import type { Castle, Hero, HeroClass } from "../../game/roster";
import { Portrait } from "../leaf/Portrait";
import { Tooltip, type Anchor } from "../leaf/Tooltip";
import { HeroFacts } from "./HeroFacts";
import { StatLine } from "./StatLine";
import { toneOf } from "./tones";

interface Props {
  readonly anchor: Anchor;
  readonly hero: Hero;
  readonly heroClass: HeroClass;
  readonly castle: Castle;
}

export const HeroTooltip = ({ anchor, hero, heroClass, castle }: Props) => (
  <Tooltip anchor={anchor}>
    <header className="tooltip-head">
      <div className="tooltip-portrait">
        <Portrait src={hero.portrait} name={hero.name} tone={toneOf(castle.id)} />
      </div>
      <div>
        <strong>{hero.name}</strong>
        <span>
          {heroClass.name}, {castle.name}
        </span>
        <StatLine stats={heroClass.stats} spirit={hero} />
      </div>
    </header>
    <HeroFacts hero={hero} />
  </Tooltip>
);
