# Savings interest formulas: APY, compound interest and term deposits

Small JavaScript functions for three savings calculations, with tests and no dependencies. We adapted them from the code behind our free calculators at [All in One Calculator](https://allinonecalculator.net/).

Rates are decimals everywhere: `0.05` means 5%. Invalid inputs throw a `RangeError`.

## Use it

Copy the file you need from `src/`; each one works on its own. Or download the repository and import from `src/index.js`:

```js
import { apyFromRate, compoundGrowth, termDeposit } from "./src/index.js";

apyFromRate(0.05, "monthly"); // 0.05116... = 5.12% APY

compoundGrowth({ principal: 10000, annualRate: 0.06, years: 10, contribution: 200 }).balance;
// 50969.84 to the cent, with 200 added at the end of each month

termDeposit({ deposit: 10000, rate: 0.045, start: "2027-01-01", months: 6 }).grossInterest;
// 223.15 for 181 days
```

## APY from a nominal rate

```
APY = (1 + r/n)^n - 1        continuous: e^r - 1
r   = n × ((1 + APY)^(1/n) - 1)
```

`r` is the yearly rate and `n` is the number of compounding periods a year. At a 5% rate:

| Compounding | APY |
| --- | --- |
| Annually | 5.0000% |
| Quarterly | 5.0945% |
| Monthly | 5.1162% |
| Daily | 5.1267% |
| Continuous | 5.1271% |

`apyFromInterest(principal, interest, days)` works backwards from the interest paid, using the general formula in [US Regulation DD, Appendix A](https://www.consumerfinance.gov/rules-policy/regulations/1030/a/): `(1 + interest/principal)^(365/days) - 1`. The tests include two of its worked examples.

Try it without code: [APY calculator](https://allinonecalculator.net/finance/apy-calculator).

## Compound interest with regular deposits

```
j       = (1 + r/n)^(n/m) - 1
balance = P(1 + r/n)^(nt) + D × ((1 + j)^(mt) - 1) / j
```

`P` is the starting balance, `D` the regular deposit, `m` the deposits per year and `t` the years. This form is for deposits at the end of each period and a whole number of periods. For deposits at the start, multiply the second part by `(1 + j)`. At a 0% rate the second part is simply `D × mt`. The code also handles terms that end between deposits.

Deposits and compounding can have different frequencies, such as monthly deposits with daily compounding. `yearlySchedule()` returns the balance for each year.

Try it without code: [compound interest calculator](https://allinonecalculator.net/finance/compound-interest-calculator).

## Term deposit interest by actual days

```
interest = balance × rate × days / 365
```

The function counts the real days between dates, so six months can be 181 to 184 days. Interest can be paid at maturity, monthly, quarterly, half-yearly or annually, and either paid out or added to the deposit. Each payment is rounded to the cent with BigInt arithmetic, and `taxRate` can withhold tax from each payment.

On 10,000 at 4.5% for 12 months from 1 January 2027:

| Interest | Total interest |
| --- | --- |
| Paid at maturity | 450.00 |
| Paid out monthly | 450.02 |
| Added quarterly | 457.66 |

Try it without code: [term deposit calculator](https://allinonecalculator.net/finance/term-deposit-calculator) for Australia and New Zealand.

## What these formulas leave out

- Bank fees, early withdrawal costs and rate changes during the term.
- Tax, except the flat withholding rate you pass to `termDeposit`.
- Banks that use a different day count or rounding rule. Check the product terms before relying on a cent-exact match.

The results are estimates, not financial advice.

## Run the tests

Needs Node.js 20 or later. There is nothing to install.

```
node --test
node examples/basic.js
```

Found a wrong result? Open an issue with the inputs, the result you got and the result you expected.

## Licence

The code in this folder is under the [MIT licence](LICENSE).
