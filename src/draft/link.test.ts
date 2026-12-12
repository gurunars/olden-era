import { expect, test } from "vitest";
import { boardLinkFrom } from "../bargain/link";
import { draftHash, draftLinkFrom } from "./link";

const rules = { heroBansPerCastle: 3 };

test("a draft link carries its ban limits, so both players open the draft on the same rules", () => {
  const link = { id: "a1b2c3d4-e5f6", rules, open: null };
  expect(draftLinkFrom(draftHash(link))).toEqual(link);
});

test("a hero opened over the draft has an address of its own, so Back closes it", () => {
  const link = { id: "a1b2c3d4-e5f6", rules, open: "aeos" };
  expect(draftHash(link)).toContain("/hero/aeos?");
  expect(draftLinkFrom(draftHash(link))).toEqual(link);
});

test("a draft link is not taken for a bargain board, nor a broken one for a draft", () => {
  expect(boardLinkFrom(draftHash({ id: "a1b2c3d4-e5f6", rules, open: null }))).toBeNull();
  expect(draftLinkFrom("#/draft/a1b2c3d4-e5f6?castles=1")).toBeNull();
  expect(draftLinkFrom("#/draft/a1b2c3d4-e5f6")).toBeNull();
});
