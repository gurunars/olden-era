import { expect, test } from "vitest";
import { allowedBans, defaultRules, noBans, toggled, type Bans } from "./bans";
import { roster } from "./table.fixture";

const tapped = (bans: Bans, ...heroes: string[]) =>
  heroes.reduce((now, id) => toggled(roster, defaultRules, now, id), bans);

test("a player bans up to three heroes in every castle, and a fourth in the same castle is not taken", () => {
  const bans = tapped(noBans, "temple-1", "temple-2", "temple-3", "temple-4", "hive-1");
  expect(bans.heroes).toEqual(["temple-1", "temple-2", "temple-3", "hive-1"]);
});

test("tapping a banned hero frees it, which makes room for another in that castle", () => {
  const bans = tapped(noBans, "temple-1", "temple-2", "temple-3", "temple-1", "temple-4");
  expect(bans.heroes).toEqual(["temple-2", "temple-3", "temple-4"]);
});

test("an opponent's bans beyond the limits, repeated or made up are not accepted", () => {
  expect(allowedBans(roster, defaultRules, { heroes: ["temple-1", "temple-2", "temple-3", "hive-1"] })).toBe(true);
  expect(allowedBans(roster, defaultRules, { heroes: ["temple-1", "temple-2", "temple-3", "temple-4"] })).toBe(false);
  expect(allowedBans(roster, defaultRules, { heroes: ["temple-1", "temple-1"] })).toBe(false);
  expect(allowedBans(roster, defaultRules, { heroes: ["atlantis-1"] })).toBe(false);
});
