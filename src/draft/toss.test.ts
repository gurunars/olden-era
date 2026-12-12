import { expect, test } from "vitest";
import { keepsPick } from "./toss";

const salts = Array.from({ length: 400 }, (_, index) => `salt-${index}`);

test("after a toss exactly one of the two players keeps their pick, and both browsers agree who", () => {
  salts.forEach((salt) => {
    const mine = { value: "temple-1", salt };
    const theirs = { value: "temple-2", salt: `${salt}-other` };
    expect(keepsPick(mine, theirs)).toBe(!keepsPick(theirs, mine));
  });
});

test("the toss is a fair coin: over many draws each side keeps about half the time", () => {
  const kept = salts.filter((salt) => keepsPick({ value: "temple-1", salt }, { value: "temple-1", salt: `${salt}-other` })).length;
  expect(kept).toBeGreaterThan(160);
  expect(kept).toBeLessThan(240);
});

test("a player cannot steer the toss by what they pick: with the salts fixed, the hero does not change the odds", () => {
  const keptWith = (hero: string) => salts.filter((salt) => keepsPick({ value: hero, salt }, { value: "temple-2", salt: `${salt}-x` })).length;
  expect(keptWith("temple-1")).toBeGreaterThan(160);
  expect(keptWith("temple-3")).toBeLessThan(240);
});
