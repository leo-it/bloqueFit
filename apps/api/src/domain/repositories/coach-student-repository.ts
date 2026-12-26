export type CoachStudentRecord = {
  id: string;
  coachId: string;
  studentId: string;
  deactivatedAt: Date | null;
  createdAt: Date;
  coachName: string;
  studentName: string;
};

export interface CoachStudentRepository {
  find(coachId: string, studentId: string): Promise<CoachStudentRecord | null>;
  listByStudent(studentId: string): Promise<CoachStudentRecord[]>;
  listByCoach(coachId: string): Promise<CoachStudentRecord[]>;
  deactivateActiveByCoach(coachId: string, deactivatedAt: Date): Promise<void>;
  create(coachId: string, studentId: string): Promise<CoachStudentRecord>;
  setDeactivatedAt(
    coachId: string,
    studentId: string,
    deactivatedAt: Date | null,
  ): Promise<CoachStudentRecord>;
}
