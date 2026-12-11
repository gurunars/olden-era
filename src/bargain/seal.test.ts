import { expect, test } from "vitest";
import { opens, seal } from "./seal";

test("a sealed pick opens only with the hero and salt it was sealed with", () => {
  const sealed = seal({ value: "aeos", salt: "s1" });
  expect(opens(sealed, { value: "aeos", salt: "s1" })).toBe(true);
  expect(opens(sealed, { value: "ister", salt: "s1" })).toBe(false);
  expect(opens(sealed, { value: "aeos", salt: "s2" })).toBe(false);
});

test("the same prices give the same seal whatever order they were entered in", () => {
  const oneWay = { castles: {}, heroes: { aeos: 5, ister: -20 } };
  const otherWay = { heroes: { ister: -20, aeos: 5 }, castles: {} };
  expect(seal({ value: oneWay, salt: "s" })).toBe(seal({ value: otherWay, salt: "s" }));
});
