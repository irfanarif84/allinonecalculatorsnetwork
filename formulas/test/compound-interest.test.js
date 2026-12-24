import assert from "node:assert/strict";
import { test } from "node:test";
import { compoundGrowth, yearlySchedule } from "../src/index.js";

const base = { principal: 1000, annualRate: 0.05, years: 10 };

test("lump sum: 1,000 at 5% compounded monthly for 10 years", () => {
  const result = compoundGrowth(base);
  assert.equal(result.balance.toFixed(2), "1647.01");
  assert.equal(result.interest.toFixed(2), "647.01");
});

test("monthly deposits with yearly and daily compounding", () => {
  const yearly = compoundGrowth({ ...base, compoundsPerYear: 1, contribution: 100 });
  assert.equal(yearly.balance.toFixed(2), "17065.21");
  assert.equal(yearly.totalContributions, 12000);
  const daily = compoundGrowth({ ...base, compoundsPerYear: 365, contribution: 100 });
  assert.equal(daily.balance.toFixed(2), "17185.28");
});

test("matches adding up every deposit one at a time", () => {
  for (const [n, m, timing] of [
    [1, 12, "end"],
    [12, 4, "start"],
    [365, 1, "start"],
    [2, 12, "end"],
  ]) {
    const years = 7.5;
    const yearlyFactor = (1 + 0.05 / n) ** n;
    let expected = 1000 * yearlyFactor ** years;
    for (let k = timing === "end" ? 1 : 0; timing === "end" ? k / m <= years : k / m < years; k++) {
      expected += 250 * yearlyFactor ** (years - k / m);
    }
    const { balance } = compoundGrowth({
      ...base,
      years,
      compoundsPerYear: n,
      contribution: 250,
      contributionsPerYear: m,
      timing,
    });
    assert.ok(Math.abs(balance - expected) < 1e-6);
  }
});

test("zero rate earns no interest", () => {
  const result = compoundGrowth({ ...base, annualRate: 0, contribution: 50 });
  assert.equal(result.balance, 7000);
  assert.equal(result.interest, 0);
});

test("the schedule stops at a part-year term", () => {
  const rows = yearlySchedule({ ...base, years: 2.5, contribution: 100 });
  assert.deepEqual(rows.map((row) => row.years), [1, 2, 2.5]);
  assert.equal(rows[2].totalContributions, 3000);
});

test("invalid growth inputs throw", () => {
  for (const patch of [
    { principal: -1 },
    { annualRate: -1 },
    { years: 101 },
    { compoundsPerYear: 0 },
    { contribution: NaN },
    { timing: "middle" },
  ]) {
    assert.throws(() => compoundGrowth({ ...base, ...patch }), RangeError);
  }
});
