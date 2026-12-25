import { User } from "../entities/user";
import { Role } from "../enums/role";

export type CreateUserInput = {
  externalId: string | null;
  email: string;
  displayName: string;
  role: Role;
  coachId: string | null;
  trialEndsAt: Date | null;
  passwordHash?: string | null;
};

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByExternalId(externalId: string): Promise<User | null>;
  listStudentsByCoach(coachId: string): Promise<User[]>;
  listCoaches(): Promise<User[]>;
  create(input: CreateUserInput): Promise<User>;
  update(user: User): Promise<User>;
  getPasswordHash(email: string): Promise<string | null>;
  setPasswordHash(userId: string, passwordHash: string): Promise<void>;
}
