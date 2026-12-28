export type Role = "ADMIN" | "COACH" | "STUDENT";

export function isCoachRole(role: Role): boolean {
  return role === "ADMIN" || role === "COACH";
}

export type CoachDirectory = {
  coaches: Array<{
    id: string;
    email: string;
    displayName: string;
    role: Role;
    deactivated: boolean;
    studentCount: number;
  }>;
  invites: Array<{
    id: string;
    email: string;
  }>;
};

export type MeCoach = {
  id: string;
  displayName: string;
};

export type Me = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  coaches: MeCoach[];
  hasCoachLink: boolean;
  trialEndsAt: string | null;
  trialExpired: boolean;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
};

export type Exercise = {
  id: string;
  orderLabel: string;
  name: string;
  groupName: string | null;
  prescriptionText: string | null;
  sets: number | null;
  reps: number | null;
  targetWeight: number | null;
  restSeconds: number | null;
  coachNotes: string | null;
  videoUrl: string | null;
  embedUrl: string | null;
};

export type WorkoutDay = {
  id: string;
  sortOrder: number;
  weekday: number;
  name: string;
  notes: string | null;
  exercises: Exercise[];
};

export type Routine = {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  archivedAt?: string | null;
  days: WorkoutDay[];
  completedExerciseIds?: string[];
  weekLogs?: Array<{
    exerciseItemId: string;
    rpe: number;
    weightKg: number | null;
    notes: string | null;
    videoUrl: string | null;
  }>;
};

export type WeekPlan = {
  weekStart: string;
  weekEnd: string;
  isCurrentWeek: boolean;
  previousWeekStart: string | null;
  nextWeekStart: string | null;
  routine: Routine | null;
  copySource: Routine | null;
};

export type RoutineHistoryItem = {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  archivedAt: string | null;
  createdAt: string;
  current: boolean;
};

export type StudentSummary = {
  id: string;
  email: string;
  displayName: string;
  paymentStatus: "PAID" | "PENDING" | "OVERDUE";
  paymentId: string | null;
  period: string;
  deactivated: boolean;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
};

export type Feedback = {
  id: string;
  studentId: string;
  rpe: number;
  weightKg: number | null;
  notes: string | null;
  completedAt: string;
  exerciseName?: string;
  studentName?: string;
  dayName?: string;
  routineId?: string;
};

export type NotificationItem = {
  id: string;
  type: "ROUTINE_UPDATED" | "VIDEO_ADDED" | "FEEDBACK_SENT" | "PAYMENT_ALERT" | "COACH_MESSAGE";
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type Progress = {
  weeklyCompleted: number;
  weeklyPlanned: number;
  streakDays: number;
  adherence: number;
  activeDays: string[];
  loadSeries: Array<{ date: string; weightKg: number | null; exerciseName: string }>;
  rpeSeries: Array<{ date: string; rpe: number }>;
  badges: Array<{ id: string; label: string }>;
};
