export type VerifiedIdentity = {
  externalId: string;
  email: string;
};

export interface AuthProvider {
  verifyToken(token: string): Promise<VerifiedIdentity>;
}

export const AUTH_PROVIDER = Symbol("AUTH_PROVIDER");
