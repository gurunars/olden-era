import { sha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";
import { seal, type Opened } from "../bargain/seal";

/**
 * The coin toss between two players who picked the same castle: whether I keep my pick. The coin is made from both
 * picks' salts, which each player sealed before seeing the other's, so neither can lean on it; both browsers work it out
 * alike, and exactly one of them keeps.
 */
export const keepsPick = (mine: Opened<string>, theirs: Opened<string>): boolean => {
  const mineIsLow = seal(mine) < seal(theirs);
  const [low, high] = mineIsLow ? [mine, theirs] : [theirs, mine];
  const lowKeeps = (sha256(utf8ToBytes(`${low.salt}|${high.salt}`))[0]! & 1) === 0;
  return lowKeeps === mineIsLow;
};
