import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { CreateStudentUseCase } from "../../application/use-cases/create-student.use-case";
import { GetStudentUseCase } from "../../application/use-cases/get-student.use-case";
import { ListStudentsUseCase } from "../../application/use-cases/list-students.use-case";
import {
  SendCoachMessageUseCase,
  SetStudentAccessUseCase,
  StartNewRoutineUseCase,
} from "../../application/use-cases/student-management.use-cases";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { RolesGuard } from "../guards/roles.guard";

@Controller("students")
@UseGuards(JwtAuthGuard, RolesGuard)
export class StudentsController {
  constructor(
    private readonly createStudent: CreateStudentUseCase,
    private readonly listStudents: ListStudentsUseCase,
    private readonly getStudent: GetStudentUseCase,
    private readonly setAccess: SetStudentAccessUseCase,
    private readonly sendMessage: SendCoachMessageUseCase,
    private readonly startNewRoutine: StartNewRoutineUseCase,
  ) {}

  @Post()
  @Roles(Role.COACH)
  create(@CurrentUser() user: User, @Body() body: { email: string; displayName: string }) {
    return this.createStudent.execute(user, body);
  }

  @Get()
  @Roles(Role.COACH)
  list(@CurrentUser() user: User) {
    return this.listStudents.execute(user);
  }

  @Get(":id")
  get(@CurrentUser() user: User, @Param("id") id: string) {
    return this.getStudent.execute(user, id);
  }

  @Patch(":id/access")
  @Roles(Role.COACH)
  access(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    return this.setAccess.execute(user, id, body);
  }

  @Post(":id/messages")
  @Roles(Role.COACH)
  message(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    return this.sendMessage.execute(user, id, body);
  }

  @Post(":id/routines/current")
  @Roles(Role.COACH)
  newRoutine(@CurrentUser() user: User, @Param("id") id: string) {
    return this.startNewRoutine.execute(user, id);
  }
}
