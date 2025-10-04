export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode = 400,
  ) {
    super(message)
    this.name = "AppError"
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, "VALIDATION_ERROR", 400)
    this.name = "ValidationError"
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Authentication required") {
    super(message, "AUTHENTICATION_ERROR", 401)
    this.name = "AuthenticationError"
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "Insufficient permissions") {
    super(message, "AUTHORIZATION_ERROR", 403)
    this.name = "AuthorizationError"
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, "NOT_FOUND", 404)
    this.name = "NotFoundError"
  }
}

export function handleError(error: unknown): { error: string; code?: string } {
  console.error("[v0] Error occurred:", error)

  if (error instanceof AppError) {
    return { error: error.message, code: error.code }
  }

  if (error instanceof Error) {
    // Handle specific error types
    if (error.message === "Unauthorized") {
      return { error: "Please sign in to continue", code: "UNAUTHORIZED" }
    }
    if (error.message === "Forbidden") {
      return { error: "You don't have permission to perform this action", code: "FORBIDDEN" }
    }
    return { error: error.message }
  }

  return { error: "An unexpected error occurred. Please try again." }
}

export function validateRequired(value: unknown, fieldName: string): void {
  if (!value || (typeof value === "string" && value.trim() === "")) {
    throw new ValidationError(`${fieldName} is required`)
  }
}

export function validateEmail(email: string): void {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    throw new ValidationError("Invalid email address")
  }
}

export function validateNumber(value: unknown, fieldName: string, min?: number, max?: number): void {
  const num = Number(value)
  if (isNaN(num)) {
    throw new ValidationError(`${fieldName} must be a valid number`)
  }
  if (min !== undefined && num < min) {
    throw new ValidationError(`${fieldName} must be at least ${min}`)
  }
  if (max !== undefined && num > max) {
    throw new ValidationError(`${fieldName} must be at most ${max}`)
  }
}
