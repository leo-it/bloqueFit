import { Role } from "../../domain/enums/role";

export type MeDto = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  coachId: string | null;
  trialEndsAt: string | null;
  trialExpired: boolean;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
};
