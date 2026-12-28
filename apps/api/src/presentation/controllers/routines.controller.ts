import { Body, Controller, Get, Param, Put, Query, UseGuards } from "@nestjs/common";
import { GetRoutineUseCase } from "../../application/use-cases/get-routine.use-case";
import { ListRoutineLogsUseCase } from "../../application/use-cases/list-feedbacks.use-case";
import {
  GetRoutineByIdUseCase,
  ListRoutineHistoryUseCase,
} from "../../application/use-cases/student-management.use-cases";
import { UpsertRoutineUseCase } from "../../application/use-cases/upsert-routine.use-case";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { RolesGuard } from "../guards/roles.guard";

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class RoutinesController {
  constructor(
    private readonly getRoutine: GetRoutineUseCase,
    private readonly upsertRoutine: UpsertRoutineUseCase,
    private readonly listHistory: ListRoutineHistoryUseCase,
    private readonly getRoutineById: GetRoutineByIdUseCase,
    private readonly listRoutineLogs: ListRoutineLogsUseCase,
  ) {}

  @Get("me/routine")
  @Roles(Role.STUDENT)
  myRoutine(
    @CurrentUser() user: User,
    @Query("coachId") coachId?: string,
    @Query("week") week?: string,
  ) {
    return this.getRoutine.execute(user, undefined, coachId, week);
  }

  @Get("me/routines")
  @Roles(Role.STUDENT)
  myHistory(@CurrentUser() user: User, @Query("coachId") coachId?: string) {
    return this.listHistory.execute(user, undefined, coachId);
  }

  @Get("routines/:id")
  routineById(@CurrentUser() user: User, @Param("id") id: string) {
    return this.getRoutineById.execute(user, id);
  }

  @Get("routines/:id/logs")
  routineLogs(@CurrentUser() user: User, @Param("id") id: string) {
    return this.listRoutineLogs.execute(user, id);
  }

  @Get("students/:id/routines")
  history(@CurrentUser() user: User, @Param("id") id: string) {
    return this.listHistory.execute(user, id);
  }

  @Get("students/:id/routine")
  studentRoutine(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Query("week") week?: string,
  ) {
    return this.getRoutine.execute(user, id, undefined, week);
  }

  @Put("students/:id/routine")
  @Roles(Role.COACH)
  save(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    return this.upsertRoutine.execute(user, id, body);
  }
}
