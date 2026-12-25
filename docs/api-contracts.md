# Contratos API BloqueFit

Base URL local: `http://localhost:3011`

Auth: `Authorization: Bearer <Firebase ID token>`. En desarrollo, si `AUTH_DEV_BYPASS=true`, se acepta `Bearer dev:<email>`.

`userId`, `role` y `coachId` nunca se leen del body.

Errores RFC 7807:

```json
{
  "type": "about:blank",
  "title": "Forbidden",
  "status": 403,
  "detail": "OWNERSHIP_DENIED",
  "instance": "/students/..."
}
```

Códigos: 401 no autenticado, 403 rol/ownership/trial, 404, 409, 422 validación, 429 rate limit.

## Auth

### POST /auth/sync
Público con Bearer. Throttle. Idempotente.
Salida: `MeDto`
Errores: 401, 429

### GET /me
Auth. Salida: `MeDto`

`MeDto`: `{ id, email, displayName, role, coachId, trialEndsAt, trialExpired }`

## Alumnos (COACH)

### POST /students
Body: `{ email, displayName }`
Si el email ya es alumno trial, se vincula y se limpia trial.
Si no existe, crea invite + usuario placeholder STUDENT vinculado.
Salida: `StudentSummaryDto`
Errores: 403, 409, 422

### GET /students
Lista alumnos del coach autenticado.

### GET /students/:id
Ownership: `student.coachId === currentUser.id`

## Rutinas

### GET /students/:id/routine
Coach dueño o el propio alumno. Trial vigente lee la plantilla.

### PUT /students/:id/routine
Solo COACH dueño. Body: `upsertRoutineSchema`. Notifica `ROUTINE_UPDATED` y `VIDEO_ADDED` si hay video nuevo.

### GET /me/routine
STUDENT. Trial vencido: 403 `TRIAL_EXPIRED`.

## Logs

### POST /exercise-logs
STUDENT. Trial vigente. Body: `{ exerciseItemId, rpe, weightKg?, notes?, videoUrl? }`
Transacción: crea log + `FEEDBACK_SENT` al coach si hay coach.
Errores: 403 ownership/trial, 422

### GET /feedbacks
COACH. Feedbacks recientes de alumnos asignados.

### GET /students/:id/logs
Coach dueño o el propio alumno.

## Pagos

### GET /payments
STUDENT: propios. COACH: de alumnos asignados. Query opcional `studentId`, `period`.

### PATCH /payments/:id
COACH dueño. Body: `{ status }`. Transacción + `PAYMENT_ALERT`.

## Notificaciones

### GET /notifications
Query: `unreadOnly`, `type`. Solo las del usuario autenticado.

### GET /notifications/unread-count

### PATCH /notifications/:id/read
Ownership del destinatario.

## Progreso

### GET /progress/me
STUDENT.

### GET /students/:id/progress
Coach dueño o el propio alumno.

Salida: `{ weeklyCompleted, weeklyPlanned, streakDays, adherence, loadSeries, rpeSeries, badges }`
