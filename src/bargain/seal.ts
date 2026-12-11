import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

/** A value shown together with the salt it was sealed under. */
export interface Opened<T> {
  readonly value: T;
  readonly salt: string;
}

const canonical = (value: unknown): string =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? `{${Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([key, inner]) => `${JSON.stringify(key)}:${canonical(inner)}`)
        .join(",")}}`
    : JSON.stringify(value);

/** A fingerprint that commits to the value without showing it. */
export const seal = <T>(opened: Opened<T>): string =>
  bytesToHex(sha256(utf8ToBytes(`${opened.salt}:${canonical(opened.value)}`)));

export const opens = <T>(sealed: string, opened: Opened<T>): boolean => seal(opened) === sealed;
