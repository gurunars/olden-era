import type { Hero, HeroClass } from "../../game/roster";
import { Portrait } from "../leaf/Portrait";
import { toneOf } from "./tones";

interface Props {
  readonly hero: Hero;
  readonly heroClass: HeroClass;
}

/** What a hero brings: starting stats, skills, specialty and spells. */
export const HeroFacts = ({ hero, heroClass }: Props) => (
  <div className="facts">
    <dl className="stats">
      <div>
        <dt>Атака</dt>
        <dd>{heroClass.stats.attack}</dd>
      </div>
      <div>
        <dt>Защита</dt>
        <dd>{heroClass.stats.defence}</dd>
      </div>
      <div>
        <dt>Сила магии</dt>
        <dd>{heroClass.stats.spellPower}</dd>
      </div>
      <div>
        <dt>Знания</dt>
        <dd>{heroClass.stats.knowledge}</dd>
      </div>
    </dl>
    {hero.specialty?.name && (
      <section>
        <h3>Специализация: {hero.specialty.name}</h3>
        <p>{hero.specialty.description}</p>
      </section>
    )}
    {hero.startingSkills && (
      <section>
        <h3>Начальные навыки</h3>
        <p>{hero.startingSkills}</p>
      </section>
    )}
    {hero.spells.length > 0 && (
      <section>
        <h3>Заклинания</h3>
        <ul className="spells">
          {hero.spells.map((spell) => (
            <li key={spell.name}>
              <span className="spell-icon">
                <Portrait src={spell.icon} name={spell.name} tone={toneOf(hero.castle)} />
              </span>
              {spell.name}
            </li>
          ))}
        </ul>
      </section>
    )}
  </div>
);
