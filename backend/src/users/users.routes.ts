import { Router } from 'express';
import { UsersController } from './users.controller';

export function usersRoutes(controller: UsersController) {
  return Router().post('/', controller.register);
}
