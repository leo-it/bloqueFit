import { CanActivate, ExecutionContext, Inject, Injectable } from "@nestjs/common";
import { AUTH_PROVIDER, AuthProvider } from "../../application/ports/auth-provider";
import { USER_REPOSITORY } from "../../application/ports/unit-of-work";
import { UserRepository } from "../../domain/repositories/user-repository";
import { ForbiddenError, UnauthorizedError } from "../../domain/errors/domain-error";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_PROVIDER) private readonly authProvider: AuthProvider,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: unknown;
      identity?: unknown;
    }>();
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedError("MISSING_TOKEN");
    }
    const token = header.slice(7);
    const identity = await this.authProvider.verifyToken(token);
    const user = await this.users.findByExternalId(identity.externalId);
    if (!user) {
      throw new UnauthorizedError("SYNC_REQUIRED");
    }
    if (user.isDeactivated() && !user.isStudent()) {
      throw new ForbiddenError("ACCOUNT_DISABLED");
    }
    request.identity = identity;
    request.user = user;
    return true;
  }
}
