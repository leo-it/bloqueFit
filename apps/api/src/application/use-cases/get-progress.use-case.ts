import { User } from "../../domain/entities/user";
import { ForbiddenError } from "../../domain/errors/domain-error";
import { CoachStudentRepository } from "../../domain/repositories/coach-student-repository";
import { ExerciseLogRepository } from "../../domain/repositories/exercise-log-repository";
import { RoutineRepository } from "../../domain/repositories/routine-repository";
import { UserRepository } from "../../domain/repositories/user-repository";
import { Clock } from "../ports/clock";
import { resolveStudentCoachId, studentHasCoachLink } from "../coach-context";
import { assertCanReadStudent } from "../ownership";

function startOfWeek(date: Date): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - day + 1);
  return copy;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export class GetProgressUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly logs: ExerciseLogRepository,
    private readonly routines: RoutineRepository,
    private readonly memberships: CoachStudentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(actor: User, studentId?: string, coachId?: string) {
    const now = this.clock.now();
    let targetId = actor.id;
    let scopeCoachId: string | null = null;
    if (actor.isCoach()) {
      if (!studentId) {
        throw new ForbiddenError("STUDENT_REQUIRED");
      }
      await assertCanReadStudent(actor, await this.users.findById(studentId), this.memberships);
      targetId = studentId;
      scopeCoachId = actor.id;
    } else if (studentId && studentId !== actor.id) {
      throw new ForbiddenError("OWNERSHIP_DENIED");
    } else {
      scopeCoachId = await resolveStudentCoachId(actor, coachId, this.memberships);
    }

    const student = await this.users.findById(targetId);
    const hasCoachLink = student ? await studentHasCoachLink(this.memberships, student.id) : false;
    const routine =
      student && (!hasCoachLink || scopeCoachId === null)
        ? await this.routines.findTemplate()
        : scopeCoachId
          ? await this.routines.findCurrent(targetId, scopeCoachId)
          : null;
    const logs = await this.logs.listByStudentAndCoach(targetId, scopeCoachId);
    const weekStart = startOfWeek(now);
    const weekLogs = logs.filter((log) => log.completedAt >= weekStart);
    const completedDays = new Set(weekLogs.map((log) => dateKey(log.completedAt)));
    const planned = routine?.days.length ?? 0;
    const uniqueDays = [...new Set(logs.map((log) => dateKey(log.completedAt)))].sort();
    let streak = 0;
    const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const daySet = new Set(uniqueDays);
    while (daySet.has(dateKey(cursor))) {
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    const monthPrefix = now.toISOString().slice(0, 7);
    const monthDays = uniqueDays.filter((day) => day.startsWith(monthPrefix));
    const loadSeries = logs
      .filter((log) => log.weightKg !== null)
      .slice(-20)
      .map((log) => ({
        date: dateKey(log.completedAt),
        weightKg: log.weightKg,
        exerciseName: log.exerciseName ?? "",
      }));
    const rpeSeries = logs.slice(-20).map((log) => ({
      date: dateKey(log.completedAt),
      rpe: log.rpe,
    }));
    const badges = [];
    if (streak >= 7) {
      badges.push({ id: "streak-7", label: "Racha de 7 días" });
    }
    if (streak >= 14) {
      badges.push({ id: "streak-14", label: "Racha de 14 días" });
    }
    if (logs.length >= 10) {
      badges.push({ id: "logs-10", label: "10 registros" });
    }
    if (monthDays.length >= 12) {
      badges.push({ id: "month-12", label: "12 días activos" });
    }
    return {
      weeklyCompleted: completedDays.size,
      weeklyPlanned: planned,
      streakDays: streak,
      adherence:
        planned === 0 ? 0 : Math.min(100, Math.round((completedDays.size / planned) * 100)),
      activeDays: uniqueDays,
      loadSeries,
      rpeSeries,
      badges,
    };
  }
}
