import { Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import { ListPaymentsUseCase, UpdatePaymentUseCase } from "../../application/use-cases/payment.use-cases";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { RolesGuard } from "../guards/roles.guard";

@Controller("payments")
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(
    private readonly listPayments: ListPaymentsUseCase,
    private readonly updatePayment: UpdatePaymentUseCase,
  ) {}

  @Get()
  list(
    @CurrentUser() user: User,
    @Query("studentId") studentId?: string,
    @Query("coachId") coachId?: string,
  ) {
    return this.listPayments.execute(user, studentId, coachId);
  }

  @Patch(":id")
  @Roles(Role.COACH)
  update(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    return this.updatePayment.execute(user, id, body);
  }
}
