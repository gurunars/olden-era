import data from "./roster.json";

export interface Castle {
  readonly id: string;
  readonly name: string;
}

export type ClassKind = "might" | "magic";

export interface Stats {
  readonly attack: number;
  readonly defence: number;
  readonly spellPower: number;
  readonly knowledge: number;
}

export interface HeroClass {
  readonly id: string;
  readonly name: string;
  readonly castle: string;
  readonly kind: ClassKind;
  /** What every hero of the class starts with. */
  readonly stats: Stats;
}

/** A skill or a spell a hero starts with. */
export interface Ability {
  readonly name: string;
  /** Address of its icon, or null when there is none. */
  readonly icon: string | null;
}

export interface Hero {
  readonly id: string;
  readonly name: string;
  readonly castle: string;
  readonly class: string;
  readonly startingSkills: readonly Ability[];
  readonly specialty: { readonly name: string | null; readonly description: string | null; readonly icon: string | null } | null;
  /** Spells the hero knows from the start. */
  readonly spells: readonly Ability[];
  readonly background: string | null;
  /** Address of the picture, on this site or another, or null when there is none. */
  readonly portrait: string | null;
}

export interface Roster {
  readonly castles: readonly Castle[];
  readonly classes: readonly HeroClass[];
  readonly heroes: readonly Hero[];
}

export const roster = data as Roster;

export const classesOf = (roster: Roster, castle: string): readonly HeroClass[] =>
  roster.classes.filter((heroClass) => heroClass.castle === castle);

export const heroesOf = (roster: Roster, heroClass: string): readonly Hero[] =>
  roster.heroes.filter((hero) => hero.class === heroClass);

export const findHero = (roster: Roster, id: string): Hero | undefined =>
  roster.heroes.find((hero) => hero.id === id);

export const findClass = (roster: Roster, id: string): HeroClass | undefined =>
  roster.classes.find((heroClass) => heroClass.id === id);

export const findCastle = (roster: Roster, id: string): Castle | undefined =>
  roster.castles.find((castle) => castle.id === id);
