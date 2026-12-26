import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  DeactivateCoachUseCase,
  InviteCoachUseCase,
  ListCoachesUseCase,
} from "../../application/use-cases/coach-invite.use-cases";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { RolesGuard } from "../guards/roles.guard";

@Controller("coaches")
@UseGuards(JwtAuthGuard, RolesGuard)
export class CoachesController {
  constructor(
    private readonly inviteCoach: InviteCoachUseCase,
    private readonly listCoaches: ListCoachesUseCase,
    private readonly deactivateCoach: DeactivateCoachUseCase,
  ) {}

  @Get()
  @Roles(Role.ADMIN)
  list(@CurrentUser() user: User) {
    return this.listCoaches.execute(user);
  }

  @Post("invites")
  @Roles(Role.ADMIN)
  invite(@CurrentUser() user: User, @Body() body: unknown) {
    return this.inviteCoach.execute(user, body);
  }

  @Post(":id/deactivate")
  @Roles(Role.ADMIN)
  deactivate(@CurrentUser() user: User, @Param("id") id: string) {
    return this.deactivateCoach.execute(user, id);
  }
}
