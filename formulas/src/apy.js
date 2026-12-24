/**
 * APY (annual percentage yield). Rates and yields are decimals: 0.05 means 5%.
 * Math.expm1 and Math.log1p keep very small rates accurate.
 */

/** Compounding periods in a year. "continuous" is handled separately. */
export const PERIODS_PER_YEAR = {
  annually: 1,
  semiannually: 2,
  quarterly: 4,
  monthly: 12,
  weekly: 52,
  daily: 365,
};

function periodsFor(compounding) {
  if (!Object.hasOwn(PERIODS_PER_YEAR, compounding)) {
    throw new RangeError(`Unknown compounding: ${compounding}`);
  }
  return PERIODS_PER_YEAR[compounding];
}

/**
 * APY = (1 + r/n)^n - 1, or e^r - 1 for continuous compounding.
 * @param {number} rate nominal yearly rate, 0 to 1
 * @param {string} compounding a key of PERIODS_PER_YEAR, or "continuous"
 * @returns {number} APY as a decimal
 */
export function apyFromRate(rate, compounding) {
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
    throw new RangeError("rate must be from 0 to 1");
  }
  if (compounding === "continuous") return Math.expm1(rate);
  const n = periodsFor(compounding);
  return Math.expm1(n * Math.log1p(rate / n));
}

/**
 * r = n * ((1 + APY)^(1/n) - 1), or ln(1 + APY) for continuous compounding.
 * @param {number} apy yield as a decimal, 0 or more
 * @param {string} compounding a key of PERIODS_PER_YEAR, or "continuous"
 * @returns {number} nominal yearly rate as a decimal
 */
export function rateFromApy(apy, compounding) {
  if (!Number.isFinite(apy) || apy < 0) throw new RangeError("apy must be 0 or more");
  if (compounding === "continuous") return Math.log1p(apy);
  const n = periodsFor(compounding);
  return n * Math.expm1(Math.log1p(apy) / n);
}

/**
 * APY from the interest a fixed deposit pays over its term, using the general
 * formula in US Regulation DD, Appendix A, Part I:
 * APY = (1 + interest / principal)^(365 / days) - 1.
 * Assumes the principal and interest stay on deposit for the whole term.
 * @param {number} principal above 0
 * @param {number} interest interest earned over the term, 0 or more
 * @param {number} days whole days in the term, 1 or more
 * @returns {number} APY as a decimal
 */
export function apyFromInterest(principal, interest, days) {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError("principal must be above 0");
  }
  if (!Number.isFinite(interest) || interest < 0) {
    throw new RangeError("interest must be 0 or more");
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError("days must be a whole number, 1 or more");
  }
  const apy = Math.expm1((365 / days) * Math.log1p(interest / principal));
  if (!Number.isFinite(apy)) throw new RangeError("the yield is too large to calculate");
  return apy;
}
