import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { User } from "../../domain/entities/user";
import { Role } from "../../domain/enums/role";
import { ForbiddenError } from "../../domain/errors/domain-error";
import { ROLES_KEY } from "../decorators/roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{ user: User }>();
    const allowed = roles.some((role) => {
      if (role === Role.COACH) {
        return request.user.isCoach();
      }
      if (role === Role.ADMIN) {
        return request.user.isAdmin();
      }
      return request.user.role === role;
    });
    if (!allowed) {
      throw new ForbiddenError("ROLE_FORBIDDEN");
    }
    return true;
  }
}
