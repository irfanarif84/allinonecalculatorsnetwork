import assert from "node:assert/strict";
import { test } from "node:test";
import { roundCents, termDeposit } from "../src/index.js";

const run = (patch) => termDeposit({ deposit: 10000, rate: 0.045, start: "2027-01-01", ...patch });

test("12 months at maturity", () => {
  const result = run({ months: 12 });
  assert.equal(result.maturityDate, "2028-01-01");
  assert.equal(result.grossInterest, 450);
  assert.equal(result.paidAtMaturity, 10450);
});

test("six months depends on the start date", () => {
  const january = run({ months: 6 });
  assert.equal(january.totalDays, 181);
  assert.equal(january.grossInterest, 223.15);
  assert.equal(run({ months: 6, start: "2027-07-01" }).totalDays, 184);
});

test("terms in days", () => {
  assert.equal(run({ days: 182 }).grossInterest, 224.38);
  const parts = run({ days: 100, frequency: "monthly" }).payments;
  assert.deepEqual(parts.map((p) => p.days), [31, 28, 31, 10]);
});

test("interest paid out monthly or added quarterly", () => {
  const monthly = run({ months: 12, frequency: "monthly" });
  assert.equal(monthly.payments.length, 12);
  assert.equal(monthly.payments[0].gross, 38.22);
  assert.equal(monthly.grossInterest, 450.02);
  assert.equal(monthly.paidAtMaturity, 10038.22);
  const added = run({ months: 12, frequency: "quarterly", addInterest: true });
  assert.equal(added.grossInterest, 457.66);
  assert.equal(added.paidAtMaturity, 10457.66);
});

test("a leap day is counted", () => {
  const result = run({ months: 24, frequency: "annually" });
  assert.equal(result.totalDays, 731);
  assert.equal(result.grossInterest, 901.23);
});

test("month-end start dates do not drift", () => {
  const { payments } = run({ months: 3, start: "2027-01-31", frequency: "monthly" });
  assert.deepEqual(payments.map((p) => p.date), ["2027-02-28", "2027-03-31", "2027-04-30"]);
});

test("withheld tax", () => {
  const result = run({ months: 12, taxRate: 0.33 });
  assert.equal(result.tax, 148.5);
  assert.equal(result.netInterest, 301.5);
});

test("an exact half cent rounds up on very large amounts", () => {
  assert.equal(roundCents(1.005), 1.01);
  const { payments } = termDeposit({
    deposit: 100_000_000,
    rate: 1,
    start: "2100-08-01",
    months: 59,
    frequency: "monthly",
    addInterest: true,
    taxRate: 0.3,
  });
  assert.equal(payments[58].tax, 66172916.24);
  assert.equal(payments[58].balance, 2838082851.91);
});

test("invalid term deposit inputs throw", () => {
  for (const patch of [
    { months: 12, deposit: 0 },
    { months: 12, rate: 1.01 },
    { months: 12, start: "2027-02-30" },
    { months: 121 },
    { months: 1.5 },
    { months: 12, days: 365 },
    {},
    { months: 2, frequency: "quarterly" },
    { months: 12, frequency: "weekly" },
    { months: 12, taxRate: 1 },
  ]) {
    assert.throws(() => run(patch), RangeError);
  }
});
