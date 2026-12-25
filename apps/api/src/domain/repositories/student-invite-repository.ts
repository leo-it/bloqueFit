export type StudentInviteRecord = {
  id: string;
  email: string;
  coachId: string;
  consumedAt: Date | null;
};

export interface StudentInviteRepository {
  findPendingByEmail(email: string): Promise<StudentInviteRecord | null>;
  create(email: string, coachId: string): Promise<StudentInviteRecord>;
  consume(id: string, consumedAt: Date): Promise<void>;
}
