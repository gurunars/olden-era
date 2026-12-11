import type { Ability, Hero } from "../../game/roster";
import { Portrait } from "../leaf/Portrait";
import { toneOf } from "./tones";

const Abilities = ({ title, abilities, tone }: { readonly title: string; readonly abilities: readonly Ability[]; readonly tone: string }) =>
  abilities.length === 0 ? null : (
    <section>
      <h3>{title}</h3>
      <ul className="abilities">
        {abilities.map((ability) => (
          <li key={ability.name}>
            <span className="ability-icon">
              <Portrait src={ability.icon} name={ability.name} tone={tone} />
            </span>
            {ability.name}
          </li>
        ))}
      </ul>
    </section>
  );

/** What a hero brings: starting skills, spells and specialty. */
export const HeroFacts = ({ hero }: { readonly hero: Hero }) => (
  <div className="facts">
    <Abilities title="Начальные навыки" abilities={hero.startingSkills} tone={toneOf(hero.castle)} />
    <Abilities title="Заклинания" abilities={hero.spells} tone={toneOf(hero.castle)} />
    {hero.specialty?.name && (
      <section>
        <h3 className="specialty-title">
          <span className="ability-icon">
            <Portrait src={hero.specialty.icon} name={hero.specialty.name} tone={toneOf(hero.castle)} />
          </span>
          Специализация: {hero.specialty.name}
        </h3>
        <p>{hero.specialty.description}</p>
      </section>
    )}
  </div>
);
