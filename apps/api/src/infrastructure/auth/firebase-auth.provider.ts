import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { AuthProvider, VerifiedIdentity } from "../../application/ports/auth-provider";
import { UnauthorizedError } from "../../domain/errors/domain-error";

export class FirebaseAuthProvider implements AuthProvider {
  constructor(
    projectId: string,
    clientEmail: string,
    privateKey: string,
  ) {
    if (getApps().length === 0) {
      initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: privateKey.replace(/\\n/g, "\n"),
        }),
      });
    }
  }

  async verifyToken(token: string): Promise<VerifiedIdentity> {
    try {
      const decoded = await getAuth().verifyIdToken(token);
      if (!decoded.email) {
        throw new UnauthorizedError("EMAIL_REQUIRED");
      }
      return { externalId: decoded.uid, email: decoded.email };
    } catch {
      throw new UnauthorizedError("INVALID_TOKEN");
    }
  }
}
