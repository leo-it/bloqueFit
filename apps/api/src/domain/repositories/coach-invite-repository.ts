export type CoachInviteRecord = {
  id: string;
  email: string;
  invitedById: string;
  consumedAt: Date | null;
};

export interface CoachInviteRepository {
  findPendingByEmail(email: string): Promise<CoachInviteRecord | null>;
  listPending(): Promise<CoachInviteRecord[]>;
  create(email: string, invitedById: string): Promise<CoachInviteRecord>;
  consume(id: string, consumedAt: Date): Promise<void>;
}
