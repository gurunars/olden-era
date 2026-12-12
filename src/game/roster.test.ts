import { expect, test } from "vitest";
import { findClass, findHero, roster, type Hero } from "./roster";

const knows = (hero: Hero, skill: string) => hero.startingSkills.some((known) => known.name.startsWith(skill));

test("a hero's starting morale and luck add up their Leadership and Luck skills and their specialty", () => {
  roster.heroes.forEach((hero) => {
    expect(hero.morale >= (knows(hero, "Лидерство") ? 1 : 0), `${hero.name}: morale`).toBe(true);
    expect(hero.luck >= (knows(hero, "Удача") ? 1 : 0), `${hero.name}: luck`).toBe(true);
  });
  expect(findHero(roster, "rhea")).toMatchObject({ morale: 0, luck: 2 });
  expect(findHero(roster, "aeos")).toMatchObject({ morale: 2, luck: 0 });
  expect(findHero(roster, "goldentongue")).toMatchObject({ morale: 1 });
  expect(findHero(roster, "bulwark")).toMatchObject({ morale: 0, luck: 0 });
});

test("heroes start with the spells their own page lists, not only those their specialty names", () => {
  const spells = (id: string) => findHero(roster, id)?.spells.map((spell) => spell.name);
  expect(spells("adahn")).toEqual(["Покров тьмы", "Воля некроманта"]);
  expect(spells("aeos")).toEqual([]);
  expect(spells("rufus")).toContain("Искусная перемотка жизни");
  roster.heroes.flatMap((hero) => hero.spells).forEach((spell) => expect(spell.icon, spell.name).toMatch(/^https:\/\//));
});

test("no specialty reads with the game's unfilled number slots such as {0}", () => {
  const unfilled = roster.heroes.filter((hero) => /\{\d\}/.test(hero.specialty?.description ?? "")).map((hero) => hero.id);
  expect(unfilled).toEqual([]);
});

test("campaign-only heroes, which no multiplayer template offers, are not on the board", () => {
  ["valentina", "galthran", "thant", "lafiur"].forEach((id) => expect(findHero(roster, id), id).toBeUndefined());
  expect(roster.heroes).toHaveLength(105);
});

test("every hero shows a starting army, each stack with its count and picture", () => {
  const armyless = roster.heroes.filter((hero) => hero.army.length === 0).map((hero) => hero.id);
  expect(armyless).toEqual([]);
  expect(findHero(roster, "aeos")?.army.map((troop) => `${troop.name} ${troop.count}`)).toEqual([
    "Мечник 14–20",
    "Арбалетчик 10–14",
    "Грифон 5–7",
  ]);
  roster.heroes.flatMap((hero) => hero.army).forEach((troop) => expect(troop.icon, troop.name).toMatch(/^https:\/\//));
});

test("each class shows the two higher classes it leads to, with what each gives and the expert skills that unlock it", () => {
  roster.classes.forEach((heroClass) => expect(heroClass.subclasses, heroClass.id).toHaveLength(2));
  const knight = findClass(roster, "knight");
  expect(knight?.subclasses.map((subclass) => subclass.name).sort()).toEqual(["Идеал", "Сорвиголова"]);
  const ideal = knight?.subclasses.find((subclass) => subclass.name === "Идеал");
  expect(ideal?.description).toBe("Все дружественные существа всегда наносят максимальный и получают минимальный урон.");
  expect(ideal?.requires.map((skill) => skill.name)).toEqual([
    "Экспертный боевой порядок",
    "Экспертный призыв аватара",
    "Экспертная магия дня",
    "Экспертная дипломатия",
    "Экспертная тактика",
  ]);
  roster.classes
    .flatMap((heroClass) => heroClass.subclasses)
    .flatMap((subclass) => [subclass.icon, ...subclass.requires.map((skill) => skill.icon)])
    .forEach((icon) => expect(icon).toMatch(/^https:\/\//));
});
