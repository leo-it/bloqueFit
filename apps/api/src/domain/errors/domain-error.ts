export class DomainError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly title: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "UNAUTHORIZED") {
    super(message, 401, "Unauthorized");
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "FORBIDDEN") {
    super(message, 403, "Forbidden");
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "NOT_FOUND") {
    super(message, 404, "Not Found");
  }
}

export class ConflictError extends DomainError {
  constructor(message = "CONFLICT") {
    super(message, 409, "Conflict");
  }
}

export class ValidationError extends DomainError {
  constructor(message = "VALIDATION_ERROR") {
    super(message, 422, "Unprocessable Entity");
  }
}
