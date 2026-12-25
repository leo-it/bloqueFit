import { PrismaClient } from "@prisma/client";
import { User } from "../../domain/entities/user";
import { CreateUserInput, UserRepository } from "../../domain/repositories/user-repository";
import { toDomainUser, toPrismaRole } from "./mappers";

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomainUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? toDomainUser(row) : null;
  }

  async findByExternalId(externalId: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { externalId } });
    return row ? toDomainUser(row) : null;
  }

  async listCoaches(): Promise<User[]> {
    const rows = await this.prisma.user.findMany({
      where: { role: { in: ["ADMIN", "COACH"] } },
      orderBy: { displayName: "asc" },
    });
    return rows.map(toDomainUser);
  }

  async listStudentsByCoach(coachId: string): Promise<User[]> {
    const rows = await this.prisma.user.findMany({
      where: { coachId, role: "STUDENT" },
      orderBy: { displayName: "asc" },
    });
    return rows.map(toDomainUser);
  }

  async create(input: CreateUserInput): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        externalId: input.externalId,
        email: input.email,
        displayName: input.displayName,
        role: toPrismaRole(input.role),
        coachId: input.coachId,
        trialEndsAt: input.trialEndsAt,
        passwordHash: input.passwordHash ?? null,
      },
    });
    return toDomainUser(row);
  }

  async update(user: User): Promise<User> {
    const row = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        externalId: user.props.externalId,
        email: user.email,
        displayName: user.props.displayName,
        role: toPrismaRole(user.role),
        coachId: user.coachId,
        trialEndsAt: user.props.trialEndsAt,
        age: user.props.age,
        heightCm: user.props.heightCm,
        weightKg: user.props.weightKg,
        deactivatedAt: user.props.deactivatedAt,
      },
    });
    return toDomainUser(row);
  }

  async getPasswordHash(email: string): Promise<string | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row?.passwordHash ?? null;
  }

  async setPasswordHash(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }
}
