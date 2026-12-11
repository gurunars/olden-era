import type { ReactNode } from "react";
import type { Hero } from "../../game/roster";
import { Amount } from "../leaf/Amount";
import { Portrait } from "../leaf/Portrait";
import type { Anchor } from "../leaf/Tooltip";
import { toneOf } from "./tones";

export type Mark = "banned" | "mine" | "theirs";

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

const marks: Readonly<Record<Mark, string>> = { banned: "Запрет", mine: "Вы", theirs: "Соперник" };

interface Props {
  readonly hero: Hero;
  readonly href: string;
  readonly amount: number;
  readonly mark: Mark | null;
  /** Called with where the tile is while the pointer or the keyboard is on it, and with null when it leaves. */
  readonly onPoint: (anchor: Anchor | null) => void;
  /** Called instead of following the link on a plain click, when set. */
  readonly onOpen: (() => void) | null;
  /** Sets the price right on the card, in place of the price tag, while prices are being set. */
  readonly stepper: ReactNode | null;
}

/** Opens in place on a plain click; a click with a modifier key still follows the link. */
export const opened = (event: React.MouseEvent, onOpen: (() => void) | null) => {
  if (onOpen === null || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  onOpen();
};

export const HeroTile = ({ hero, href, amount, mark, onPoint, onOpen, stepper }: Props) => (
  <div className={mark ? `hero hero-${mark}` : "hero"}>
    <a
      className="hero-link"
      href={href}
      onClick={(event) => opened(event, onOpen)}
      onMouseEnter={(event) => onPoint(event.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => onPoint(null)}
      onFocus={(event) => onPoint(event.currentTarget.getBoundingClientRect())}
      onBlur={() => onPoint(null)}
    >
      <span className="hero-name">{hero.name}</span>
      <span className="hero-face">
        <Portrait src={hero.portrait} name={hero.name} tone={toneOf(hero.castle)} />
        {stepper === null && (
          <span className="hero-price">
            <Amount amount={amount} />
          </span>
        )}
        {(hero.morale !== 0 || hero.luck !== 0) && (
          <span className="hero-spirit">
            {hero.morale !== 0 && <span title={`Боевой дух: ${signed(hero.morale)}`}>🚩{signed(hero.morale)}</span>}
            {hero.luck !== 0 && <span title={`Удача: ${signed(hero.luck)}`}>🍀{signed(hero.luck)}</span>}
          </span>
        )}
        {mark && <span className="hero-mark">{marks[mark]}</span>}
      </span>
      <span
        className="hero-stats"
        aria-label={`Атака ${hero.stats.attack}, защита ${hero.stats.defence}, сила магии ${hero.stats.spellPower}, знания ${hero.stats.knowledge}`}
      >
        <span>⚔️{hero.stats.attack}</span>
        <span>🛡️{hero.stats.defence}</span>
        <span>🔮{hero.stats.spellPower}</span>
        <span>📖{hero.stats.knowledge}</span>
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
      </span>
      {hero.spells.length > 0 && (
        <span className="hero-kit">
          {hero.spells.map((spell) => (
            <span key={spell.name} className="kit-spell" title={`Заклинание: ${spell.name}`}>
              <Portrait src={spell.icon} name={spell.name} tone={toneOf(hero.castle)} />
            </span>
          ))}
        </span>
      )}
      {hero.army.length > 0 && (
        <span className="hero-army">
          {hero.army.map((troop, index) => (
            <span key={index} className="troop" title={`${troop.name}: ${troop.count}`}>
              <Portrait src={troop.icon} name={troop.name} tone={toneOf(hero.castle)} />
              <span className="troop-range">{troop.count}</span>
            </span>
          ))}
        </span>
      )}
    </a>
    {stepper}
  </div>
);
