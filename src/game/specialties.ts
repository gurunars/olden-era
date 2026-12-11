import type { Hero, Roster } from "./roster";

/** A type of specialty, such as logistics or attack, that a penalty can single out across every castle. */
export interface SpecialtyKind {
  readonly id: string;
  readonly name: string;
}

/** Each kind with what its specialties say (spaces in the game's text may be non-breaking), checked in this order: the first that matches a specialty's effect names its kind. */
const rules: readonly (SpecialtyKind & { readonly says: RegExp })[] = [
  { id: "spell", name: "Своё заклинание", says: /^Владеет\sзаклинанием/ },
  { id: "creatures", name: "Существа", says: /прирост/i },
  { id: "logistics", name: "Логистика", says: /очков\sдвижения|пересечённой\sместности/ },
  { id: "strike", name: "Удар героя", says: /удар\sгероя/i },
  { id: "attack", name: "Атака", says: /урона\sобычными\sатаками|от\sего\sатаки/ },
  { id: "defence", name: "Защита", says: /получают\s–\d+%\sурона|^Неуязвим\sдля\sотрицательных/ },
  { id: "spirit", name: "Боевой дух и удача", says: /боевой\sдух|удач/i },
  { id: "economy", name: "Ресурсы", says: /^Ежедневно\sприносит/ },
  { id: "experience", name: "Опыт", says: /к\sопыту/ },
  { id: "diplomacy", name: "Дипломатия", says: /силе\sубеждения/ },
  { id: "magic", name: "Магия", says: /заклинани|книг[уи]\sмагии|книгу\sзаклинаний|концентрации/ },
  { id: "necromancy", name: "Некромантия", says: /некромант|скелет/i },
  { id: "avatar", name: "Аватар", says: /аватар/i },
  { id: "tactics", name: "Тактика и скорость", says: /тактической\sфазе|к\sскорости\sвсех\sсуществ/ },
];

const other: SpecialtyKind = { id: "other", name: "Особые" };

export const specialtyKinds: readonly SpecialtyKind[] = [...rules.map(({ id, name }) => ({ id, name })), other];

/** The kind of a hero's specialty, read from what it does. */
export const specialtyKindOfHero = (hero: Hero): SpecialtyKind => {
  const says = hero.specialty?.description ?? "";
  const rule = rules.find((known) => known.says.test(says));
  return rule ? { id: rule.id, name: rule.name } : other;
};

export const specialtyKindOf = (hero: Hero): string => specialtyKindOfHero(hero).id;

export const heroesOfKind = (roster: Roster, kind: string): readonly Hero[] =>
  roster.heroes.filter((hero) => specialtyKindOf(hero) === kind);
