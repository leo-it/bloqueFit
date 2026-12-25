import { PaymentStatus as PrismaPaymentStatus, Role as PrismaRole, User as PrismaUser } from "@prisma/client";
import { User } from "../../domain/entities/user";
import { PaymentStatus } from "../../domain/enums/payment-status";
import { Role } from "../../domain/enums/role";

export function toDomainUser(row: PrismaUser): User {
  return new User({
    id: row.id,
    externalId: row.externalId,
    email: row.email,
    displayName: row.displayName,
    role: row.role as Role,
    coachId: row.coachId,
    trialEndsAt: row.trialEndsAt,
    age: row.age,
    heightCm: row.heightCm,
    weightKg: decimalToNumber(row.weightKg),
    deactivatedAt: row.deactivatedAt,
  });
}

export function toPrismaRole(role: Role): PrismaRole {
  return role as PrismaRole;
}

export function toDomainPaymentStatus(status: PrismaPaymentStatus): PaymentStatus {
  return status as PaymentStatus;
}

export function decimalToNumber(value: { toNumber(): number } | number | null): number | null {
  if (value === null) {
    return null;
  }
  if (typeof value === "number") {
    return value;
  }
  return value.toNumber();
}
