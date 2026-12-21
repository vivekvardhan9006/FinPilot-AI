/** Money helpers: amounts are stored in rupees (number) but all arithmetic
 * happens in paise (integer minor units) to avoid floating point drift. */

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  return paise / 100;
}

export function addMoney(a: number, b: number): number {
  return fromPaise(toPaise(a) + toPaise(b));
}

export function subtractMoney(a: number, b: number): number {
  return fromPaise(toPaise(a) - toPaise(b));
}

export function sumMoney(values: number[]): number {
  return fromPaise(values.reduce((acc, v) => acc + toPaise(v), 0));
}

export function multiplyMoney(amount: number, factor: number): number {
  return fromPaise(Math.round(toPaise(amount) * factor));
}

export function percentOf(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return (toPaise(part) / toPaise(whole)) * 100;
}

/** Ratio of two money amounts, safe against zero/negative divisors. */
export function safeRatio(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return part / whole;
}

/** Standard monthly SIP future value (annuity-due, monthly compounding).
 * i = expected annual rate / 12 / 100, n = months. */
export function sipFutureValue(
  monthlyInvestment: number,
  annualReturnPercent: number,
  years: number
): { invested: number; estimatedReturns: number; maturityValue: number } {
  const i = annualReturnPercent / 12 / 100;
  const n = Math.round(years * 12);
  const invested = multiplyMoney(monthlyInvestment, n);
  let fv: number;
  if (i === 0) {
    fv = invested;
  } else {
    const growth = Math.pow(1 + i, n);
    fv = monthlyInvestment * ((growth - 1) / i) * (1 + i);
  }
  const maturityValue = Math.round(fv * 100) / 100;
  return {
    invested,
    estimatedReturns: subtractMoney(maturityValue, invested),
    maturityValue,
  };
}

export type CompoundingFrequency = "yearly" | "half-yearly" | "quarterly" | "monthly";

export function compoundInterest(
  principal: number,
  annualRatePercent: number,
  years: number,
  frequency: CompoundingFrequency
): { principal: number; interestEarned: number; maturityValue: number } {
  const perYear: Record<CompoundingFrequency, number> = {
    yearly: 1,
    "half-yearly": 2,
    quarterly: 4,
    monthly: 12,
  };
  const n = perYear[frequency];
  const amount =
    principal * Math.pow(1 + annualRatePercent / 100 / n, n * years);
  const maturityValue = Math.round(amount * 100) / 100;
  return {
    principal,
    interestEarned: subtractMoney(maturityValue, principal),
    maturityValue,
  };
}
