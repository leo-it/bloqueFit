import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { GetProgressUseCase } from "../../application/use-cases/get-progress.use-case";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { RolesGuard } from "../guards/roles.guard";

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProgressController {
  constructor(private readonly getProgress: GetProgressUseCase) {}

  @Get("progress/me")
  @Roles(Role.STUDENT)
  me(@CurrentUser() user: User) {
    return this.getProgress.execute(user);
  }

  @Get("students/:id/progress")
  student(@CurrentUser() user: User, @Param("id") id: string) {
    return this.getProgress.execute(user, id);
  }
}
