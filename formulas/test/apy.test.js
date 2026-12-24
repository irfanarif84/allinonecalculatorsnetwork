import assert from "node:assert/strict";
import { test } from "node:test";
import { apyFromInterest, apyFromRate, rateFromApy } from "../src/index.js";

const close = (actual, expected, tolerance = 1e-12) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);
const percent = (value) => (value * 100).toFixed(2);

test("rate to APY at 5%", () => {
  close(apyFromRate(0.05, "annually"), 0.05);
  close(apyFromRate(0.05, "semiannually"), 0.050625);
  close(apyFromRate(0.05, "quarterly"), 0.0509453369140625);
  close(apyFromRate(0.05, "monthly"), 0.051161897881733);
  close(apyFromRate(0.05, "daily"), 0.0512674964674473);
  close(apyFromRate(0.05, "continuous"), 0.0512710963760241);
});

test("APY to rate", () => {
  close(rateFromApy(0.045, "monthly"), 0.0440977128052422);
  for (const c of ["annually", "quarterly", "weekly", "daily", "continuous"]) {
    for (const r of [0, 1e-9, 0.05, 1]) close(rateFromApy(apyFromRate(r, c), c), r, 1e-9);
  }
});

test("Regulation DD Appendix A examples", () => {
  assert.equal(percent(apyFromInterest(1000, 30.37, 182)), "6.18");
  assert.equal(percent(apyFromInterest(1000, 26.68, 183)), "5.39");
});

test("a 365-day term gives interest / principal", () => {
  close(apyFromInterest(10000, 450, 365), 0.045);
});

test("invalid APY inputs throw", () => {
  assert.throws(() => apyFromRate(-0.01, "monthly"), RangeError);
  assert.throws(() => apyFromRate(NaN, "monthly"), RangeError);
  assert.throws(() => apyFromRate(0.05, "hourly"), RangeError);
  assert.throws(() => rateFromApy(-0.01, "monthly"), RangeError);
  assert.throws(() => apyFromInterest(0, 10, 30), RangeError);
  assert.throws(() => apyFromInterest(1000, 10, 30.5), RangeError);
  assert.throws(() => apyFromInterest(1, 1e9, 1), RangeError);
});
