import type { Stats } from "../../game/roster";

const shown = [
  { stat: "attack", glyph: "⚔️", label: "Атака" },
  { stat: "defence", glyph: "🛡️", label: "Защита" },
  { stat: "spellPower", glyph: "🔮", label: "Сила магии" },
  { stat: "knowledge", glyph: "📖", label: "Знания" },
] as const;

/** A hero's starting stats on one line, each behind its glyph. */
export const StatLine = ({ stats }: { readonly stats: Stats }) => (
  <ul className="stat-line">
    {shown.map(({ stat, glyph, label }) => (
      <li key={stat} title={label} aria-label={`${label}: ${stats[stat]}`}>
        <span aria-hidden="true">{glyph}</span>
        {stats[stat]}
      </li>
    ))}
  </ul>
);
