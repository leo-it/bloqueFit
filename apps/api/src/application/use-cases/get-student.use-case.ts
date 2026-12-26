import { User } from "../../domain/entities/user";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { assertCanReadStudent } from "../ownership";

export class GetStudentUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly memberships: CoachStudentRepository,
  ) {}

  async execute(actor: User, studentId: string) {
    const student = await assertCanReadStudent(
      actor,
      await this.users.findById(studentId),
      this.memberships,
    );
    const links = await this.memberships.listByStudent(student.id);
    const coachLink = actor.isCoach()
      ? links.find((link) => link.coachId === actor.id)
      : undefined;
    return {
      id: student.id,
      email: student.email,
      displayName: student.props.displayName,
      coaches: links
        .filter((link) => link.deactivatedAt === null)
        .map((link) => ({ id: link.coachId, displayName: link.coachName })),
      age: student.props.age,
      heightCm: student.props.heightCm,
      weightKg: student.props.weightKg,
      deactivated: coachLink ? coachLink.deactivatedAt !== null : false,
    };
  }
}
