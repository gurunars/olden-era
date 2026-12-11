import { expect, test } from "vitest";
import { wayUp } from "./history";

const board = "#/board/a1b2c3d4?budget=100&castle=3";

test("closing a dialog or page opened from the board steps back, so Back does not return to it", () => {
  expect(wayUp({ from: board }, board)).toBe("back");
});

test("a page opened straight from a shared link goes up to the board in its place, not out of the app", () => {
  expect(wayUp(null, board)).toBe("replace");
  expect(wayUp({ from: "#/board/a1b2c3d4/castle/temple?budget=100&castle=3" }, board)).toBe("replace");
});
