export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function startOfIsoWeek(date: Date): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - day + 1);
  return copy;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export function parseWeekStart(raw: string | undefined, now: Date): Date {
  if (!raw) {
    return startOfIsoWeek(now);
  }
  const parsed = new Date(`${raw.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return startOfIsoWeek(now);
  }
  return startOfIsoWeek(parsed);
}

function spanDays(startsOn: Date, endsOn: Date): number {
  const start = Date.UTC(startsOn.getUTCFullYear(), startsOn.getUTCMonth(), startsOn.getUTCDate());
  const end = Date.UTC(endsOn.getUTCFullYear(), endsOn.getUTCMonth(), endsOn.getUTCDate());
  return Math.round((end - start) / 86_400_000);
}

export function isExactWeek(
  routine: { startsOn: Date; endsOn: Date; archivedAt: Date | null },
  monday: Date,
): boolean {
  return (
    routine.archivedAt === null &&
    dateKey(routine.startsOn) === dateKey(monday) &&
    spanDays(routine.startsOn, routine.endsOn) <= 6
  );
}

function coversMonday(
  routine: { startsOn: Date; endsOn: Date; archivedAt: Date | null },
  monday: Date,
): boolean {
  const key = dateKey(monday);
  return routine.archivedAt === null && dateKey(routine.startsOn) <= key && dateKey(routine.endsOn) >= key;
}

export function selectWeekRoutine<T extends { startsOn: Date; endsOn: Date; archivedAt: Date | null }>(
  routines: T[],
  monday: Date,
  allowLegacy: boolean,
): T | null {
  const exact = routines.find((routine) => isExactWeek(routine, monday));
  if (exact) {
    return exact;
  }
  if (!allowLegacy) {
    return null;
  }
  return (
    routines
      .filter((routine) => coversMonday(routine, monday) && spanDays(routine.startsOn, routine.endsOn) > 6)
      .sort((left, right) => right.startsOn.getTime() - left.startsOn.getTime())[0] ?? null
  );
}

export function neighborWeekStart<T extends { startsOn: Date; endsOn: Date; archivedAt: Date | null }>(
  routines: T[],
  monday: Date,
  direction: -1 | 1,
  now: Date,
): string | null {
  const target = addDays(monday, direction * 7);
  const allowLegacy = dateKey(target) === dateKey(startOfIsoWeek(now));
  return selectWeekRoutine(routines, target, allowLegacy) ? dateKey(target) : null;
}
