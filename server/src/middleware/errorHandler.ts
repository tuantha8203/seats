import type { ErrorRequestHandler, RequestHandler } from 'express'
import { AppError } from '../errors.js'

export const notFoundApi: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Not found'))
}

/** True for the error express.json() raises on a malformed body. */
const isJsonParseError = (err: unknown) =>
  (err as { type?: string } | null)?.type === 'entity.parse.failed'

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  _next,
) => {
  if (err instanceof AppError) {
    res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message } })
    return
  }
  if (isJsonParseError(err)) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body is not valid JSON',
      },
    })
    return
  }
  console.error(err)
  res
    .status(500)
    .json({ error: { code: 'INTERNAL', message: 'Something went wrong' } })
}
