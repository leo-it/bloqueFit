import { ValidationError } from "../errors/domain-error";

export class BillingPeriod {
  private constructor(readonly value: string) {}

  static create(value: string): BillingPeriod {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
      throw new ValidationError("PERIOD_INVALID");
    }
    return new BillingPeriod(value);
  }

  static fromDate(date: Date): BillingPeriod {
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return new BillingPeriod(`${date.getUTCFullYear()}-${month}`);
  }
}
