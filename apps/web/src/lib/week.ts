export function formatWeekRange(start: string, end: string): string {
  const format = new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return `${format.format(new Date(`${start}T00:00:00Z`))} – ${format.format(new Date(`${end}T00:00:00Z`))}`;
}

export function shiftWeek(start: string, direction: -1 | 1): string {
  const date = new Date(`${start}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + direction * 7);
  return date.toISOString().slice(0, 10);
}

export function withWeekQuery(path: string, coachId: string | null, week?: string | null): string {
  const params = new URLSearchParams();
  if (coachId) {
    params.set("coachId", coachId);
  }
  if (week) {
    params.set("week", week);
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
