import { User } from "../../domain/entities/user";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { Clock } from "../ports/clock";
import { toMeDto } from "./sync-auth.use-case";
import { MeDto } from "../dto/me.dto";

export class GetMeUseCase {
  constructor(
    private readonly clock: Clock,
    private readonly memberships: CoachStudentRepository,
  ) {}

  async execute(user: User): Promise<MeDto> {
    const links = user.isStudent() ? await this.memberships.listByStudent(user.id) : [];
    return toMeDto(user, this.clock.now(), links);
  }
}
