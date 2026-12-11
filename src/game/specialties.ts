import type { Hero, Roster } from "./roster";

/** A type of specialty, such as logistics or attack, that a penalty can single out across every castle. */
export interface SpecialtyKind {
  readonly id: string;
  readonly name: string;
}

interface Rule {
  /** The kind a matching specialty belongs to, or null for specialties no meta price can single out. */
  readonly kind: SpecialtyKind | null;
  readonly says: RegExp;
}

const kind = (id: string, name: string, says: RegExp): Rule => ({ kind: { id, name }, says });

/**
 * What specialties of each kind say (spaces in the game's text may be non-breaking), checked in this order: the first that matches
 * a specialty's effect decides. A specialty around one spell or one creature is about that spell or creature, not a kind of hero,
 * so it has no kind; its rule comes first so that its wording about speed or damage does not place it in another.
 */
const rules: readonly Rule[] = [
  { kind: null, says: /^Владеет\sзаклинанием/ },
  { kind: null, says: /прирост/i },
  kind("logistics", "Логистика", /очков\sдвижения|пересечённой\sместности/),
  kind("strike", "Удар героя", /удар\sгероя/i),
  kind("attack", "Атака", /урона\sобычными\sатаками|от\sего\sатаки/),
  kind("defence", "Защита", /получают\s–\d+%\sурона|^Неуязвим\sдля\sотрицательных/),
  kind("spirit", "Боевой дух и удача", /боевой\sдух|удач/i),
  kind("economy", "Ресурсы", /^Ежедневно\sприносит/),
  kind("experience", "Опыт", /к\sопыту/),
  kind("diplomacy", "Дипломатия", /силе\sубеждения/),
  kind("magic", "Магия", /заклинани|книг[уи]\sмагии|книгу\sзаклинаний|концентрации/),
  kind("necromancy", "Некромантия", /некромант|скелет/i),
  kind("avatar", "Аватар", /аватар/i),
  kind("tactics", "Тактика и скорость", /тактической\sфазе|к\sскорости\sвсех\sсуществ/),
];

const other: SpecialtyKind = { id: "other", name: "Особые" };

export const specialtyKinds: readonly SpecialtyKind[] = [...rules.flatMap((rule) => (rule.kind ? [rule.kind] : [])), other];

/** The kind of a hero's specialty, read from what it does, or null when it is about one spell or one creature. */
export const specialtyKindOfHero = (hero: Hero): SpecialtyKind | null => {
  const says = hero.specialty?.description ?? "";
  const rule = rules.find((known) => known.says.test(says));
  return rule ? rule.kind : other;
};

export const specialtyKindOf = (hero: Hero): string | null => specialtyKindOfHero(hero)?.id ?? null;

export const heroesOfKind = (roster: Roster, kind: string): readonly Hero[] =>
  roster.heroes.filter((hero) => specialtyKindOf(hero) === kind);
