import { PrismaClient } from "@prisma/client";
import {
  CoachInviteRecord,
  CoachInviteRepository,
} from "../../domain/repositories/coach-invite-repository";

export class PrismaCoachInviteRepository implements CoachInviteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findPendingByEmail(email: string): Promise<CoachInviteRecord | null> {
    const row = await this.prisma.coachInvite.findFirst({
      where: { email, consumedAt: null },
    });
    return row
      ? {
          id: row.id,
          email: row.email,
          invitedById: row.invitedById,
          consumedAt: row.consumedAt,
        }
      : null;
  }

  async listPending(): Promise<CoachInviteRecord[]> {
    const rows = await this.prisma.coachInvite.findMany({
      where: { consumedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      invitedById: row.invitedById,
      consumedAt: row.consumedAt,
    }));
  }

  async create(email: string, invitedById: string): Promise<CoachInviteRecord> {
    const row = await this.prisma.coachInvite.create({
      data: { email, invitedById },
    });
    return {
      id: row.id,
      email: row.email,
      invitedById: row.invitedById,
      consumedAt: row.consumedAt,
    };
  }

  async consume(id: string, consumedAt: Date): Promise<void> {
    await this.prisma.coachInvite.update({
      where: { id },
      data: { consumedAt },
    });
  }
}
