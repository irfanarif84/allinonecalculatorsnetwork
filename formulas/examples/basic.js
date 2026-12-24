import { apyFromRate, compoundGrowth, termDeposit } from "../src/index.js";

const apy = apyFromRate(0.05, "monthly");
console.log(`5% compounded monthly = ${(apy * 100).toFixed(4)}% APY`);

const savings = compoundGrowth({ principal: 10000, annualRate: 0.06, years: 10, contribution: 200 });
console.log(`Balance after 10 years = ${savings.balance.toFixed(2)}`);

const deposit = termDeposit({ deposit: 10000, rate: 0.045, start: "2027-01-01", months: 6 });
console.log(`Interest over ${deposit.totalDays} days = ${deposit.grossInterest.toFixed(2)}`);
