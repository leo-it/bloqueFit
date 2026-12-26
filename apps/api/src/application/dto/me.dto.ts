import { Role } from "../../domain/enums/role";

export type MeCoachDto = {
  id: string;
  displayName: string;
};

export type MeDto = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  coaches: MeCoachDto[];
  hasCoachLink: boolean;
  trialEndsAt: string | null;
  trialExpired: boolean;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
};
