import { Request, RequestHandler } from 'express';
import { DomainError } from '../shared/errors';
import { SessionsService } from '../sessions/sessions.service';

export function bearerToken(req: Request) {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(req.get('authorization') ?? '')?.[1];
  if (!token) throw new DomainError('INVALID_SESSION');
  return token;
}

export function authenticate(sessions: SessionsService): RequestHandler {
  return async (req, res, next) => {
    res.locals.userId = await sessions.authenticate(bearerToken(req));
    next();
  };
}
