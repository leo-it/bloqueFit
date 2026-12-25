ALTER TYPE "Role" ADD VALUE 'ADMIN';

CREATE TABLE "coach_invites" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "coach_invites_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "coach_invites_email_key" ON "coach_invites"("email");
CREATE INDEX "coach_invites_email_idx" ON "coach_invites"("email");

ALTER TABLE "coach_invites" ADD CONSTRAINT "coach_invites_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
