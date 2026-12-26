import { Role } from "../enums/role";

export type UserProps = {
  id: string;
  externalId: string | null;
  email: string;
  displayName: string;
  role: Role;
  trialEndsAt: Date | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  deactivatedAt: Date | null;
};

export class User {
  constructor(readonly props: UserProps) {}

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get role(): Role {
    return this.props.role;
  }

  isAdmin(): boolean {
    return this.props.role === Role.ADMIN;
  }

  isCoach(): boolean {
    return this.props.role === Role.COACH || this.props.role === Role.ADMIN;
  }

  isStudent(): boolean {
    return this.props.role === Role.STUDENT;
  }

  isTrial(now: Date, hasCoachLink: boolean): boolean {
    return (
      this.isStudent() &&
      !hasCoachLink &&
      this.props.trialEndsAt !== null &&
      this.props.trialEndsAt.getTime() > now.getTime()
    );
  }

  isTrialExpired(now: Date, hasCoachLink: boolean): boolean {
    return (
      this.isStudent() &&
      !hasCoachLink &&
      this.props.trialEndsAt !== null &&
      this.props.trialEndsAt.getTime() <= now.getTime()
    );
  }

  isDeactivated(): boolean {
    return this.props.deactivatedAt !== null;
  }
}
