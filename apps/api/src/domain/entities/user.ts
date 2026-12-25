import { Role } from "../enums/role";

export type UserProps = {
  id: string;
  externalId: string | null;
  email: string;
  displayName: string;
  role: Role;
  coachId: string | null;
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

  get coachId(): string | null {
    return this.props.coachId;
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

  isTrial(now: Date): boolean {
    return (
      this.isStudent() &&
      this.props.coachId === null &&
      this.props.trialEndsAt !== null &&
      this.props.trialEndsAt.getTime() > now.getTime()
    );
  }

  isTrialExpired(now: Date): boolean {
    return (
      this.isStudent() &&
      this.props.coachId === null &&
      this.props.trialEndsAt !== null &&
      this.props.trialEndsAt.getTime() <= now.getTime()
    );
  }

  isDeactivated(): boolean {
    return this.props.deactivatedAt !== null;
  }
}
