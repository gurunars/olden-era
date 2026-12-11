import type { Hero } from "../../game/roster";
import { Amount } from "../leaf/Amount";
import { Portrait } from "../leaf/Portrait";
import type { Anchor } from "../leaf/Tooltip";
import { toneOf } from "./tones";

export type Mark = "banned" | "mine" | "theirs";

const marks: Readonly<Record<Mark, string>> = { banned: "Запрет", mine: "Вы", theirs: "Соперник" };

interface Props {
  readonly hero: Hero;
  readonly href: string;
  readonly amount: number;
  readonly mark: Mark | null;
  /** Called with where the tile is while the pointer or the keyboard is on it, and with null when it leaves. */
  readonly onPoint: (anchor: Anchor | null) => void;
}

export const HeroTile = ({ hero, href, amount, mark, onPoint }: Props) => (
  <a
    className={mark ? `hero hero-${mark}` : "hero"}
    href={href}
    onMouseEnter={(event) => onPoint(event.currentTarget.getBoundingClientRect())}
    onMouseLeave={() => onPoint(null)}
    onFocus={(event) => onPoint(event.currentTarget.getBoundingClientRect())}
    onBlur={() => onPoint(null)}
  >
    <span className="hero-name">{hero.name}</span>
    <span className="hero-face">
      <Portrait src={hero.portrait} name={hero.name} tone={toneOf(hero.castle)} />
      <span className="hero-price">
        <Amount amount={amount} />
      </span>
      {mark && <span className="hero-mark">{marks[mark]}</span>}
    </span>
    <span className="hero-kit">
      {hero.specialty?.name && (
        <span className="kit-specialty" title={`Специализация: ${hero.specialty.name}`}>
          <Portrait src={hero.specialty.icon} name={hero.specialty.name} tone={toneOf(hero.castle)} />
        </span>
      )}
      {hero.startingSkills.map((skill) => (
        <span key={skill.name} title={`Навык: ${skill.name}`}>
          <Portrait src={skill.icon} name={skill.name} tone={toneOf(hero.castle)} />
        </span>
      ))}
      {hero.spells.map((spell) => (
        <span key={spell.name} className="kit-spell" title={`Заклинание: ${spell.name}`}>
          <Portrait src={spell.icon} name={spell.name} tone={toneOf(hero.castle)} />
        </span>
      ))}
    </span>
  </a>
);
