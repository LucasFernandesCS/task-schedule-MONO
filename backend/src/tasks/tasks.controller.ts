import { Request, Response } from 'express';
import { TasksService } from './tasks.service';
import { assignmentSchema, createTaskSchema, idSchema, updateTaskSchema } from './tasks.schemas';

type AuthResponse = Response<unknown, { userId: string }>;

export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  create = async (req: Request, res: AuthResponse) => {
    const input = createTaskSchema.parse(req.body);
    res.status(201).json(await this.tasks.create(res.locals.userId, input));
  };

  edit = async (req: Request, res: AuthResponse) => {
    const id = idSchema.parse(req.params.id);
    const input = updateTaskSchema.parse(req.body);
    res.json(await this.tasks.edit(id, res.locals.userId, input));
  };

  remove = async (req: Request, res: AuthResponse) => {
    await this.tasks.remove(idSchema.parse(req.params.id), res.locals.userId);
    res.sendStatus(204);
  };

  assign = async (req: Request, res: AuthResponse) => {
    const id = idSchema.parse(req.params.id);
    const { assigneeId } = assignmentSchema.parse(req.body);
    res.json(await this.tasks.assign(id, res.locals.userId, assigneeId));
  };

  assigned = async (_req: Request, res: AuthResponse) => {
    res.json(await this.tasks.assigned(res.locals.userId));
  };

  overdue = async (_req: Request, res: AuthResponse) => {
    res.json(await this.tasks.overdue(res.locals.userId));
  };
}
