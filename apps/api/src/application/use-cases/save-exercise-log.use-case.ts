import { saveExerciseLogSchema } from "@bloquefit/shared";
import { User } from "../../domain/entities/user";
import { NotificationType } from "../../domain/enums/notification-type";
import { ForbiddenError, NotFoundError, ValidationError } from "../../domain/errors/domain-error";
import { RpeScore } from "../../domain/value-objects/rpe-score";
import { VideoUrl } from "../../domain/value-objects/video-url";
import { Clock } from "../ports/clock";
import { UnitOfWork } from "../ports/unit-of-work";
import { assertActiveStudentAccess } from "../ownership";

function startOfIsoWeek(date: Date): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - day + 1);
  return copy;
}

export class SaveExerciseLogUseCase {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(actor: User, raw: unknown) {
    const now = this.clock.now();
    const parsed = saveExerciseLogSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError("LOG_INVALID");
    }
    const rpe = RpeScore.create(parsed.data.rpe);
    const video = VideoUrl.optional(
      typeof parsed.data.videoUrl === "string" ? parsed.data.videoUrl : null,
    );
    return this.unitOfWork.run(async (ctx) => {
      const links = await ctx.memberships.listByStudent(actor.id);
      assertActiveStudentAccess(actor, now, links.length > 0);
      const found = await ctx.routines.findExerciseById(parsed.data.exerciseItemId);
      if (!found) {
        throw new NotFoundError("EXERCISE_NOT_FOUND");
      }
      const ownsAssignedRoutine =
        found.routine.studentId === actor.id &&
        found.routine.coachId !== null &&
        links.some(
          (link) => link.coachId === found.routine.coachId && link.deactivatedAt === null,
        );
      const ownsTemplate = links.length === 0 && found.routine.isTemplate;
      if (!ownsAssignedRoutine && !ownsTemplate) {
        throw new ForbiddenError("OWNERSHIP_DENIED");
      }
      const weekStart = startOfIsoWeek(now);
      const existing = await ctx.logs.findLatestSince(
        actor.id,
        parsed.data.exerciseItemId,
        weekStart,
      );
      const payload = {
        rpe: rpe.value,
        weightKg: parsed.data.weightKg ?? null,
        notes: parsed.data.notes ?? null,
        videoUrl: video?.href ?? null,
        embedUrl: video?.embedUrl ?? null,
      };
      if (existing) {
        return ctx.logs.update(existing.id, payload);
      }
      const log = await ctx.logs.create({
        exerciseItemId: parsed.data.exerciseItemId,
        studentId: actor.id,
        ...payload,
        completedAt: now,
      });
      if (found.routine.coachId) {
        await ctx.notifications.create({
          userId: found.routine.coachId,
          type: NotificationType.FEEDBACK_SENT,
          title: "Nuevo feedback",
          body: `${actor.props.displayName} registró RPE ${rpe.value} en ${found.exercise.name}.`,
        });
      }
      return log;
    });
  }
}
