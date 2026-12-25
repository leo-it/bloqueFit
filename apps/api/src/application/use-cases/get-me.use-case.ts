import { User } from "../../domain/entities/user";
import { Clock } from "../ports/clock";
import { toMeDto } from "./sync-auth.use-case";
import { MeDto } from "../dto/me.dto";

export class GetMeUseCase {
  constructor(private readonly clock: Clock) {}

  execute(user: User): MeDto {
    return toMeDto(user, this.clock.now());
  }
}
