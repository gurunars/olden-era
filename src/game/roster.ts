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

/** A skill or a spell a hero starts with. */
export interface Ability {
  readonly name: string;
  /** Address of its icon, or null when there is none. */
  readonly icon: string | null;
}

/** A higher class a hero of the class becomes by learning every skill it requires to expert level. */
export interface Subclass {
  readonly name: string;
  /** What the hero gains. */
  readonly description: string;
  readonly icon: string | null;
  /** The expert skills that unlock it. */
  readonly requires: readonly Ability[];
}

export interface HeroClass {
  readonly id: string;
  readonly name: string;
  readonly castle: string;
  readonly kind: ClassKind;
  readonly subclasses: readonly Subclass[];
}

/** One stack of creatures a hero starts with. */
export interface Troop {
  readonly name: string;
  /** How many there may be, as the game gives it: a range such as "14–20". */
  readonly count: string;
  readonly icon: string | null;
}

/** Morale and luck a hero starts with; both are 0 unless a starting skill raises them. */
export interface Spirit {
  readonly morale: number;
  readonly luck: number;
}

export interface Hero extends Spirit {
  /** The hero's own starting stats. */
  readonly stats: Stats;
  readonly id: string;
  readonly name: string;
  readonly castle: string;
  readonly class: string;
  readonly startingSkills: readonly Ability[];
  readonly specialty: { readonly name: string | null; readonly description: string | null; readonly icon: string | null } | null;
  /** Spells the hero knows from the start. */
  readonly spells: readonly Ability[];
  /** Creatures the hero starts with, or none where no source lists them. */
  readonly army: readonly Troop[];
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
