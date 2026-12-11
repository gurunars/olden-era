import type { Spirit, Stats } from "../../game/roster";

const stats = [
  { stat: "attack", glyph: "⚔️", label: "Атака" },
  { stat: "defence", glyph: "🛡️", label: "Защита" },
  { stat: "spellPower", glyph: "🔮", label: "Сила магии" },
  { stat: "knowledge", glyph: "📖", label: "Знания" },
] as const;

const spirits = [
  { stat: "morale", glyph: "🚩", label: "Боевой дух" },
  { stat: "luck", glyph: "🍀", label: "Удача" },
] as const;

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

interface Props {
  readonly stats: Stats;
  /** Morale and luck, for a hero; a class has none of its own. */
  readonly spirit: Spirit | null;
}

/** Starting stats on one line, each behind its glyph, with morale and luck after them for a hero. */
export const StatLine = ({ stats: values, spirit }: Props) => (
  <ul className="stat-line">
    {stats.map(({ stat, glyph, label }) => (
      <li key={stat} title={label} aria-label={`${label}: ${values[stat]}`}>
        <span aria-hidden="true">{glyph}</span>
        {values[stat]}
      </li>
    ))}
    {spirit &&
      spirits.map(({ stat, glyph, label }) => (
        <li key={stat} className="stat-spirit" title={label} aria-label={`${label}: ${signed(spirit[stat])}`}>
          <span aria-hidden="true">{glyph}</span>
          {signed(spirit[stat])}
        </li>
      ))}
  </ul>
);
