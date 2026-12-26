import { Body, Controller, Get, NotFoundException, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import {
  DevChangePasswordUseCase,
  DevLoginUseCase,
  DevRegisterUseCase,
  DevResetPasswordUseCase,
} from "../../application/use-cases/dev-auth.use-case";
import { GetMeUseCase } from "../../application/use-cases/get-me.use-case";
import { UpdateProfileUseCase } from "../../application/use-cases/student-management.use-cases";
import { SyncAuthUseCase } from "../../application/use-cases/sync-auth.use-case";
import { User } from "../../domain/entities/user";
import { env } from "../../infrastructure/config/load-env";
import { CurrentUser } from "../decorators/current-user.decorator";
import { BearerGuard } from "../guards/bearer.guard";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";

@Controller()
export class AuthController {
  constructor(
    private readonly syncAuth: SyncAuthUseCase,
    private readonly getMe: GetMeUseCase,
    private readonly devLogin: DevLoginUseCase,
    private readonly devRegister: DevRegisterUseCase,
    private readonly devChangePassword: DevChangePasswordUseCase,
    private readonly devResetPassword: DevResetPasswordUseCase,
    private readonly updateProfile: UpdateProfileUseCase,
  ) {}

  @Post("auth/dev-login")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  login(@Body() body: unknown) {
    if (!env.AUTH_DEV_BYPASS) {
      throw new NotFoundException();
    }
    return this.devLogin.execute(body);
  }

  @Post("auth/dev-register")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  register(@Body() body: unknown) {
    if (!env.AUTH_DEV_BYPASS) {
      throw new NotFoundException();
    }
    return this.devRegister.execute(body);
  }

  @Post("auth/dev-reset-password")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  resetPassword(@Body() body: unknown) {
    if (!env.AUTH_DEV_BYPASS) {
      throw new NotFoundException();
    }
    return this.devResetPassword.execute(body);
  }

  @Post("auth/dev-change-password")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(JwtAuthGuard)
  changePassword(@CurrentUser() user: User, @Body() body: unknown) {
    if (!env.AUTH_DEV_BYPASS) {
      throw new NotFoundException();
    }
    return this.devChangePassword.execute(user, body);
  }

  @Post("auth/sync")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(BearerGuard)
  sync(@Req() request: { token: string }) {
    return this.syncAuth.execute(request.token);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: User) {
    return this.getMe.execute(user);
  }

  @Patch("me/profile")
  @UseGuards(JwtAuthGuard)
  profile(@CurrentUser() user: User, @Body() body: unknown) {
    return this.updateProfile.execute(user, body);
  }
}
