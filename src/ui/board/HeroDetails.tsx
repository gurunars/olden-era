import type { Hero, HeroClass } from "../../game/roster";
import { HeroFacts } from "./HeroFacts";
import { StatLine } from "./StatLine";
import { Subclasses } from "./Subclasses";
import { toneOf } from "./tones";
import "./hero-details.css";

/** Everything about a hero: stats, morale and luck, skills, army, spells, specialty with its effect, and the classes it leads to. */
export const HeroDetails = ({ hero, heroClass }: { readonly hero: Hero; readonly heroClass: HeroClass }) => (
  <div className="hero-details">
    <StatLine hero={{ ...hero.stats, ...hero }} />
    <HeroFacts hero={hero} />
    <Subclasses subclasses={heroClass.subclasses} tone={toneOf(hero.castle)} />
  </div>
);
