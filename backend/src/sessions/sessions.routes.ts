import { Router } from 'express';
import { SessionsController } from './sessions.controller';

export function sessionsRoutes(controller: SessionsController) {
  return Router().post('/', controller.login).delete('/', controller.logout);
}
