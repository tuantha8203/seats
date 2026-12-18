/** An error with an HTTP status and a stable code the frontend can rely on. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}
