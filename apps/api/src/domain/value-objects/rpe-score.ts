import { ValidationError } from "../errors/domain-error";

export class RpeScore {
  private constructor(readonly value: number) {}

  static create(value: number): RpeScore {
    if (!Number.isInteger(value) || value < 1 || value > 10) {
      throw new ValidationError("RPE_INVALID");
    }
    return new RpeScore(value);
  }

  band(): "EASY" | "MODERATE" | "HARD" | "MAX" {
    if (this.value <= 4) {
      return "EASY";
    }
    if (this.value <= 7) {
      return "MODERATE";
    }
    if (this.value <= 9) {
      return "HARD";
    }
    return "MAX";
  }
}
