import type { Spirit, Stats } from "../../game/roster";

const shown = [
  { stat: "attack", glyph: "⚔️", label: "Атака" },
  { stat: "defence", glyph: "🛡️", label: "Защита" },
  { stat: "spellPower", glyph: "🔮", label: "Сила магии" },
  { stat: "knowledge", glyph: "📖", label: "Знания" },
  { stat: "morale", glyph: "🚩", label: "Боевой дух" },
  { stat: "luck", glyph: "🍀", label: "Удача" },
] as const;

const spirited = new Set(["morale", "luck"]);
const worded = (stat: string, value: number) => (spirited.has(stat) && value > 0 ? `+${value}` : String(value));

/** A hero's starting stats, morale and luck on one line, each behind its glyph. */
export const StatLine = ({ hero }: { readonly hero: Stats & Spirit }) => (
  <ul className="stat-line">
    {shown.map(({ stat, glyph, label }) => (
      <li key={stat} className={spirited.has(stat) ? "stat-spirit" : undefined} title={label} aria-label={`${label}: ${worded(stat, hero[stat])}`}>
        <span aria-hidden="true">{glyph}</span>
        {worded(stat, hero[stat])}
      </li>
    ))}
  </ul>
);
