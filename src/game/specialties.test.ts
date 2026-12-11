import { expect, test } from "vitest";
import { roster } from "./roster";
import { heroesOfKind, specialtyKinds } from "./specialties";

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

test("every hero falls in exactly one kind, and only the truly odd ones in «Особые»", () => {
  const counted = specialtyKinds.reduce((sum, kind) => sum + heroesOfKind(roster, kind.id).length, 0);
  expect(counted).toBe(roster.heroes.length);
  expect(ids("other")).toEqual(["tavi", "dhuvri"]);
});
