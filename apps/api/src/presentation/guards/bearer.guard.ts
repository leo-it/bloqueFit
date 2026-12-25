import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { UnauthorizedError } from "../../domain/errors/domain-error";

@Injectable()
export class BearerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      token?: string;
    }>();
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedError("MISSING_TOKEN");
    }
    request.token = header.slice(7);
    return true;
  }
}
