import { RequestHandler, Router } from 'express';
import { TasksController } from './tasks.controller';

export function tasksRoutes(controller: TasksController, authentication: RequestHandler) {
  const router = Router();
  router.use(authentication);
  router.post('/', controller.create);
  router.get('/assigned', controller.assigned);
  router.get('/overdue', controller.overdue);
  router.patch('/:id', controller.edit);
  router.patch('/:id/assignee', controller.assign);
  router.delete('/:id', controller.remove);
  return router;
}
