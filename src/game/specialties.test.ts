import { expect, test } from "vitest";
import { roster } from "./roster";
import { heroesOfKind, specialtyKindOf, specialtyKinds } from "./specialties";

const ids = (kind: string) => heroesOfKind(roster, kind).map((hero) => hero.id);

test("a logistics penalty hits exactly the heroes whose specialty speeds them across the map", () => {
  expect(ids("logistics")).toEqual(["ister", "leon-sticky-fingers", "eith", "fleu", "nihil", "ulkuth"]);
});

test("attack and defence heroes are told apart by whether their army deals more or takes less damage", () => {
  expect(ids("attack")).toEqual(["edgar", "gorel-spearhead", "niev", "grellekh"]);
  expect(ids("defence")).toEqual(["bulwark", "xirr", "hel-ghat"]);
});

test("a specialty is read through the game's non-breaking spaces, so the experience heroes all count", () => {
  expect(ids("experience")).toEqual(["pip", "daliar", "kelarr", "nor"]);
});

test("no meta price singles out heroes of one spell or one creature: those have no kind at all", () => {
  expect(specialtyKinds.map((kind) => kind.name)).not.toContain("Существа");
  expect(specialtyKinds.map((kind) => kind.name)).not.toContain("Своё заклинание");
  const kindless = roster.heroes.filter((hero) => specialtyKindOf(hero) === null).map((hero) => hero.id);
  expect(kindless).toContain("julius");
  expect(kindless).toContain("john-johnson");
  expect(kindless).toHaveLength(50);
});

test("a specialty that fits no kind is left out of meta prices rather than lumped into a catch-all", () => {
  expect(specialtyKinds.map((kind) => kind.name)).not.toContain("Особые");
  const kindless = roster.heroes.filter((hero) => specialtyKindOf(hero) === null).map((hero) => hero.id);
  expect(kindless).toEqual(expect.arrayContaining(["tavi", "dhuvri"]));
});

test("every other hero falls in exactly one kind", () => {
  const counted = specialtyKinds.reduce((sum, kind) => sum + heroesOfKind(roster, kind.id).length, 0);
  expect(counted).toBe(roster.heroes.length - 50);
});
