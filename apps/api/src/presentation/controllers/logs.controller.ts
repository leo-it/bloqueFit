import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ListFeedbacksUseCase } from "../../application/use-cases/list-feedbacks.use-case";
import { SaveExerciseLogUseCase } from "../../application/use-cases/save-exercise-log.use-case";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { RolesGuard } from "../guards/roles.guard";

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class LogsController {
  constructor(
    private readonly saveLog: SaveExerciseLogUseCase,
    private readonly listFeedbacks: ListFeedbacksUseCase,
  ) {}

  @Post("exercise-logs")
  @Roles(Role.STUDENT)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  create(@CurrentUser() user: User, @Body() body: unknown) {
    return this.saveLog.execute(user, body);
  }

  @Get("feedbacks")
  @Roles(Role.COACH)
  feedbacks(@CurrentUser() user: User, @Query("studentId") studentId?: string) {
    return this.listFeedbacks.execute(user, studentId);
  }

  @Get("students/:id/logs")
  logs(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Query("coachId") coachId?: string,
  ) {
    return this.listFeedbacks.execute(user, id, coachId);
  }
}
