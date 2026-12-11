import type { Ability, Hero, Troop } from "../../game/roster";
import { specialtyKindOfHero } from "../../game/specialties";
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

const Army = ({ troops, tone }: { readonly troops: readonly Troop[]; readonly tone: string }) =>
  troops.length === 0 ? null : (
    <section>
      <h3>Стартовая армия</h3>
      <ul className="army">
        {troops.map((troop, index) => (
          <li key={index} title={troop.name}>
            <span className="troop-icon">
              <Portrait src={troop.icon} name={troop.name} tone={tone} />
            </span>
            <span className="troop-count">{troop.count}</span>
            <span className="troop-name">{troop.name}</span>
          </li>
        ))}
      </ul>
    </section>
  );

/** What a hero brings: starting skills, army, spells and specialty. */
export const HeroFacts = ({ hero }: { readonly hero: Hero }) => (
  <div className="facts">
    <Abilities title="Начальные навыки" abilities={hero.startingSkills} tone={toneOf(hero.castle)} />
    <Army troops={hero.army} tone={toneOf(hero.castle)} />
    <Abilities title="Заклинания" abilities={hero.spells} tone={toneOf(hero.castle)} />
    {hero.specialty?.name && (
      <section>
        <h3 className="specialty-title">
          <span className="ability-icon">
            <Portrait src={hero.specialty.icon} name={hero.specialty.name} tone={toneOf(hero.castle)} />
          </span>
          Специализация: {hero.specialty.name}
        </h3>
        {specialtyKindOfHero(hero) && <span className="specialty-kind">Тип: {specialtyKindOfHero(hero)?.name}</span>}
        <p>{hero.specialty.description}</p>
      </section>
    )}
  </div>
);
