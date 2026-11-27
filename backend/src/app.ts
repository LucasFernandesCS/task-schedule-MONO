import express from 'express';
import { PrismaClient } from '@prisma/client';
import { Clock, systemClock } from './shared/clock';
import { authenticate } from './middlewares/authentication';
import { handleError } from './middlewares/errors';
import { UsersRepository } from './users/users.repository';
import { UsersService } from './users/users.service';
import { UsersController } from './users/users.controller';
import { usersRoutes } from './users/users.routes';
import { SessionsService } from './sessions/sessions.service';
import { SessionsRepository } from './sessions/sessions.repository';
import { SessionsController } from './sessions/sessions.controller';
import { sessionsRoutes } from './sessions/sessions.routes';
import { TasksRepository } from './tasks/tasks.repository';
import { TasksService } from './tasks/tasks.service';
import { TasksController } from './tasks/tasks.controller';
import { tasksRoutes } from './tasks/tasks.routes';

export function createApp(db: PrismaClient, clock: Clock = systemClock) {
  const users = new UsersRepository(db);
  const sessions = new SessionsService(new SessionsRepository(db), users, clock);
  const tasks = new TasksService(new TasksRepository(db), clock);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ strict: false }));
  app.use('/users', usersRoutes(new UsersController(new UsersService(users))));
  app.use('/sessions', sessionsRoutes(new SessionsController(sessions)));
  app.use('/tasks', tasksRoutes(new TasksController(tasks), authenticate(sessions)));
  app.use((_req, res) => { res.status(404).json({ code: 'NOT_FOUND' }); });
  app.use(handleError);
  return app;
}
