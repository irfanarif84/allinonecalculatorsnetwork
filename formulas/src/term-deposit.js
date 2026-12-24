/**
 * Term deposit interest on actual days and a 365-day year:
 * interest = balance * rate * days / 365.
 *
 * Every payment is rounded half up to the cent. The sums use BigInt cents, so
 * floating-point error never changes a cent.
 */

const DAY_MS = 86_400_000;

const MONTHS_BETWEEN = { monthly: 1, quarterly: 3, "half-yearly": 6, annually: 12 };

/** A typed decimal as an exact fraction: 0.045 becomes 45/1000. */
function exactFraction(value) {
  // 15 significant digits remove noise such as 4.1 / 100 = 0.040999999999999995.
  const [mantissa, exp = "0"] = String(Number(value.toPrecision(15))).split("e");
  const [whole, frac = ""] = mantissa.split(".");
  let num = BigInt(whole + frac);
  let den = 10n ** BigInt(frac.length);
  const e = Number(exp);
  if (e > 0) num *= 10n ** BigInt(e);
  if (e < 0) den *= 10n ** BigInt(-e);
  return [num, den];
}

const divideHalfUp = (num, den) => (2n * num + den) / (2n * den);

function toCents(amount) {
  const [num, den] = exactFraction(amount);
  return divideHalfUp(num * 100n, den);
}

const fromCents = (cents) => Number(cents) / 100;

/** Rounds to the cent, with half cents away from zero (1.005 becomes 1.01). */
export function roundCents(amount) {
  const rounded = fromCents(toCents(Math.abs(amount)));
  return amount < 0 ? -rounded : rounded;
}

function parseDay(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  if (y < 1900 || y > 2199) return null;
  const day = Date.UTC(y, m - 1, d) / DAY_MS;
  return toISO(day) === iso ? { y, m, d, day } : null;
}

const toISO = (day) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** Same day number, n months later. 31 January plus one month is the last day of February. */
function addMonths({ y, m, d }, months) {
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return Date.UTC(y, m - 1 + months, Math.min(d, lastDay)) / DAY_MS;
}

/**
 * @param {object} input
 * @param {number} input.deposit 0.01 to 100,000,000
 * @param {number} input.rate yearly rate as a decimal, 0 to 1
 * @param {string} input.start start date, "YYYY-MM-DD", in the years 1900 to 2199
 * @param {number} [input.months] term in whole months, 1 to 120
 * @param {number} [input.days] term in whole days, 1 to 3650; give months or days, not both
 * @param {"maturity"|"monthly"|"quarterly"|"half-yearly"|"annually"} [input.frequency="maturity"]
 * @param {boolean} [input.addInterest=false] add each payment to the deposit instead of paying it out
 * @param {number} [input.taxRate=0] tax withheld from each payment, as a decimal below 1
 */
export function termDeposit(input) {
  const { deposit, rate, months, days, frequency = "maturity", taxRate = 0 } = input;
  const need = (ok, message) => {
    if (!ok) throw new RangeError(message);
  };
  const wholeIn = (value, max) => Number.isInteger(value) && value >= 1 && value <= max;

  need(
    Number.isFinite(deposit) && deposit >= 0.01 && deposit <= 100_000_000,
    "deposit must be from 0.01 to 100,000,000",
  );
  need(Number.isFinite(rate) && rate >= 0 && rate <= 1, "rate must be from 0 to 1");
  need(
    Number.isFinite(taxRate) && taxRate >= 0 && taxRate < 1,
    "taxRate must be 0 or more and below 1",
  );
  need((months === undefined) !== (days === undefined), "give either months or days");
  need(
    months === undefined ? wholeIn(days, 3650) : wholeIn(months, 120),
    "the term must be 1 to 120 whole months or 1 to 3650 whole days",
  );
  const start = parseDay(input.start);
  need(start, "start must be a real date as YYYY-MM-DD, in the years 1900 to 2199");
  const regular = frequency !== "maturity";
  need(!regular || Object.hasOwn(MONTHS_BETWEEN, frequency), `Unknown frequency: ${frequency}`);

  const end = months === undefined ? start.day + days : addMonths(start, months);
  const paymentDays = [];
  if (regular) {
    const step = MONTHS_BETWEEN[frequency];
    need(addMonths(start, step) <= end, "the term is shorter than one payment period");
    // Count from the start date each time, so 31 Jan gives 28 Feb and then 31 Mar.
    for (let k = 1; addMonths(start, k * step) < end; k++) {
      paymentDays.push(addMonths(start, k * step));
    }
  }
  paymentDays.push(end);

  const [rateNum, rateDen] = exactFraction(rate);
  const [taxNum, taxDen] = exactFraction(taxRate);
  const addInterest = Boolean(input.addInterest) && regular;
  const depositCents = toCents(deposit);
  let balance = depositCents;
  let previous = start.day;
  let grossTotal = 0n;
  let taxTotal = 0n;
  let lastNet = 0n;
  const payments = [];
  for (const day of paymentDays) {
    const elapsed = day - previous;
    const gross = divideHalfUp(balance * rateNum * BigInt(elapsed), rateDen * 365n);
    const tax = divideHalfUp(gross * taxNum, taxDen);
    lastNet = gross - tax;
    if (addInterest) balance += lastNet;
    grossTotal += gross;
    taxTotal += tax;
    payments.push({
      date: toISO(day),
      days: elapsed,
      gross: fromCents(gross),
      tax: fromCents(tax),
      net: fromCents(lastNet),
      balance: fromCents(balance),
    });
    previous = day;
  }

  return {
    maturityDate: toISO(end),
    totalDays: end - start.day,
    grossInterest: fromCents(grossTotal),
    tax: fromCents(taxTotal),
    netInterest: fromCents(grossTotal - taxTotal),
    paidAtMaturity: fromCents(addInterest ? balance : depositCents + lastNet),
    payments,
  };
}
