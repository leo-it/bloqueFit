import { WEEKDAY_LABELS } from "@bloquefit/shared";

export function weekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS[weekday] ?? `Día ${weekday}`;
}

export function nextFreeWeekday(used: number[]): number {
  return [1, 2, 3, 4, 5, 6, 7].find((day) => !used.includes(day)) ?? 1;
}
