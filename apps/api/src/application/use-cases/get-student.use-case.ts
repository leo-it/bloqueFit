import { User } from "../../domain/entities/user";
import { UserRepository } from "../../domain/repositories/user-repository";
import { assertCanReadStudent } from "../ownership";

export class GetStudentUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(actor: User, studentId: string) {
    const student = assertCanReadStudent(actor, await this.users.findById(studentId));
    return {
      id: student.id,
      email: student.email,
      displayName: student.props.displayName,
      coachId: student.coachId,
      age: student.props.age,
      heightCm: student.props.heightCm,
      weightKg: student.props.weightKg,
      deactivated: student.isDeactivated(),
    };
  }
}
