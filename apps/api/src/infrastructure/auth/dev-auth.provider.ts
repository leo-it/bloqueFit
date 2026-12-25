import { AuthProvider, VerifiedIdentity } from "../../application/ports/auth-provider";
import { UnauthorizedError } from "../../domain/errors/domain-error";

export class DevAuthProvider implements AuthProvider {
  async verifyToken(token: string): Promise<VerifiedIdentity> {
    if (!token.startsWith("dev:")) {
      throw new UnauthorizedError("INVALID_TOKEN");
    }
    const email = token.slice(4).trim().toLowerCase();
    if (!email.includes("@")) {
      throw new UnauthorizedError("INVALID_TOKEN");
    }
    return { externalId: `dev-${email}`, email };
  }
}
