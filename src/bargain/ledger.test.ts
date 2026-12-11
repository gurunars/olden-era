import { expect, test } from "vitest";
import { emptyLedger, ledgerFrom, merged, type Ledger } from "./ledger";

test("a pick the opponent sealed first cannot be swapped for something else later", () => {
  const first: Ledger = { ...emptyLedger, picks: [{ seal: "pick-1", opened: null }] };
  const rewritten: Ledger = { ...emptyLedger, picks: [{ seal: "pick-2", opened: { value: "aeos", salt: "s" } }] };
  expect(merged(first, rewritten).picks[0]).toEqual({ seal: "pick-1", opened: { value: "aeos", salt: "s" } });
});

test("prices the opponent opened first cannot be swapped for others later", () => {
  const opened = { value: { castles: {}, heroes: { aeos: 5 }, specialties: {} }, salt: "s" };
  const first: Ledger = { ...emptyLedger, pricesSeal: "seal", prices: opened };
  const rewritten: Ledger = { ...first, prices: { value: { castles: {}, heroes: {}, specialties: {} }, salt: "s" } };
  expect(merged(first, rewritten).prices).toEqual(opened);
});

test("an opponent who unlocks their prices is heard withdrawing the seal", () => {
  expect(merged({ ...emptyLedger, pricesSeal: "seal" }, emptyLedger).pricesSeal).toBeNull();
});

test("an older message arriving late does not erase a pick already heard", () => {
  const current: Ledger = { ...emptyLedger, picks: [{ seal: "pick-1", opened: null }] };
  expect(merged(current, emptyLedger)).toEqual(current);
});

test("a message that is not a ledger is not taken for one", () => {
  expect(ledgerFrom(null)).toBeNull();
  expect(ledgerFrom({ pricesSeal: null, sawSeal: 7, prices: null, picks: [] })).toBeNull();
  expect(ledgerFrom({ pricesSeal: 7, prices: null, picks: [] })).toBeNull();
  expect(ledgerFrom({ pricesSeal: null, prices: { salt: "s", value: { castles: {}, heroes: { aeos: "lots" }, specialties: {} } }, picks: [] })).toBeNull();
  expect(ledgerFrom({ pricesSeal: null, prices: null, picks: [{ seal: "x" }] })).toBeNull();
});

test("a ledger sent by the other browser is read as it was sent", () => {
  const sent: Ledger = {
    pricesSeal: "seal",
    sawSeal: "theirs",
    prices: { salt: "s", value: { castles: { temple: 10 }, heroes: { aeos: -5 }, specialties: {} } },
    picks: [{ seal: "p", opened: null }],
  };
  expect(ledgerFrom(JSON.parse(JSON.stringify(sent)))).toEqual(sent);
});
