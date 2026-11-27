import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { DomainError, Failure } from '../shared/errors';

const statusByFailure: Record<Failure, number> = {
  EMAIL_IN_USE: 409,
  INVALID_CREDENTIALS: 401,
  INVALID_SESSION: 401,
  TASK_NOT_FOUND: 404,
  ASSIGNEE_NOT_FOUND: 404,
  FORBIDDEN: 403,
  PAST_DUE_DATE: 422,
};

export function handleError(error: unknown, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);

  if (error instanceof DomainError) {
    res.status(statusByFailure[error.code]).json({ code: error.code });
  } else if (error instanceof ZodError) {
    const shortPassword = error.issues.some(issue => issue.message === 'PASSWORD_TOO_SHORT');
    res.status(422).json({
      code: shortPassword ? 'PASSWORD_TOO_SHORT' : 'VALIDATION_ERROR',
      fields: error.issues.map(issue => issue.path.join('.')),
    });
  } else if (error instanceof Error && 'type' in error && error.type === 'entity.parse.failed') {
    res.status(400).json({ code: 'INVALID_JSON' });
  } else if (error instanceof Error && 'status' in error && (error.status === 413 || error.status === 415)) {
    res.status(error.status).json({ code: error.status === 413 ? 'BODY_TOO_LARGE' : 'UNSUPPORTED_ENCODING' });
  } else {
    res.status(500).json({ code: 'INTERNAL_ERROR' });
  }
}
