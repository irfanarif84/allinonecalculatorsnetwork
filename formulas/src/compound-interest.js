/**
 * Compound growth of a starting balance plus optional regular deposits.
 *
 * Deposits can have a different frequency from compounding. With n compounding
 * periods and m deposits a year, growth per deposit period is
 * j = (1 + r/n)^(n/m) - 1, and each deposit grows from its own date.
 */

const EPS = 1e-9; // absorbs floating-point noise in period counts

function check(input) {
  const { principal, annualRate, years, compoundsPerYear, contribution, contributionsPerYear } =
    input;
  const need = (ok, message) => {
    if (!ok) throw new RangeError(message);
  };
  need(Number.isFinite(principal) && principal >= 0, "principal must be 0 or more");
  need(
    Number.isFinite(annualRate) && annualRate > -1 && annualRate <= 10,
    "annualRate must be above -1 and at most 10",
  );
  need(Number.isFinite(years) && years >= 0 && years <= 100, "years must be from 0 to 100");
  need(
    Number.isInteger(compoundsPerYear) && compoundsPerYear >= 1,
    "compoundsPerYear must be a whole number, 1 or more",
  );
  need(Number.isFinite(contribution) && contribution >= 0, "contribution must be 0 or more");
  need(
    Number.isInteger(contributionsPerYear) && contributionsPerYear >= 1,
    "contributionsPerYear must be a whole number, 1 or more",
  );
  need(input.timing === "end" || input.timing === "start", 'timing must be "end" or "start"');
}

const withDefaults = (input) => ({
  compoundsPerYear: 12,
  contribution: 0,
  contributionsPerYear: 12,
  timing: "end",
  ...input,
});

function growthAt(input, t) {
  const { principal, annualRate, compoundsPerYear: n, contribution, timing } = input;
  const m = input.contributionsPerYear;
  const periodic = 1 + annualRate / n;
  const periods = m * t;
  let count = 0;
  if (contribution > 0 && t > 0) {
    count = timing === "end" ? Math.floor(periods + EPS) : Math.ceil(periods - EPS);
  }
  let fromContributions = 0;
  if (count > 0) {
    const j = Math.pow(periodic, n / m) - 1;
    const annuity = j === 0 ? count : (Math.pow(1 + j, count) - 1) / j;
    const lastDeposit = timing === "end" ? count : count - 1;
    fromContributions =
      contribution * annuity * Math.pow(1 + j, Math.max(0, periods - lastDeposit));
  }
  const balance = principal * Math.pow(periodic, n * t) + fromContributions;
  const totalContributions = contribution * count;
  return {
    years: t,
    balance,
    totalContributions,
    interest: balance - principal - totalContributions,
  };
}

/**
 * Balance at the end of the term. Amounts are not rounded.
 * @param {object} input
 * @param {number} input.principal starting balance
 * @param {number} input.annualRate nominal yearly rate as a decimal
 * @param {number} input.years term, 0 to 100; part years are allowed
 * @param {number} [input.compoundsPerYear=12]
 * @param {number} [input.contribution=0] amount of each regular deposit
 * @param {number} [input.contributionsPerYear=12]
 * @param {"end"|"start"} [input.timing="end"] when in each period deposits are made
 */
export function compoundGrowth(input) {
  const full = withDefaults(input);
  check(full);
  return growthAt(full, full.years);
}

/**
 * One row per completed year, plus a last row at the exact term when the term
 * ends part-way through a year. Takes the same input as compoundGrowth.
 */
export function yearlySchedule(input) {
  const full = withDefaults(input);
  check(full);
  const rows = [];
  const whole = Math.floor(full.years + EPS);
  for (let y = 1; y <= whole; y++) rows.push(growthAt(full, y));
  if (full.years - whole > EPS) rows.push(growthAt(full, full.years));
  return rows;
}
