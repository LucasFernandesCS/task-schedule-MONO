import { Clock } from '../shared/clock';
import { DomainError } from '../shared/errors';
import { presentTask, validateDueAt } from './deadlines';
import { TasksRepository } from './tasks.repository';
import { CreateTask, UpdateTask } from './tasks.schemas';

export class TasksService {
  constructor(private readonly tasks: TasksRepository, private readonly clock: Clock) {}

  private async requireCreator(id: string, userId: string) {
    const task = await this.tasks.activeOwner(id);
    if (!task) throw new DomainError('TASK_NOT_FOUND');
    if (task.creatorId !== userId) throw new DomainError('FORBIDDEN');
  }

  async create(userId: string, input: CreateTask) {
    const now = this.clock();
    validateDueAt(input.dueAt, now);
    return presentTask(await this.tasks.create(userId, input), now);
  }

  async edit(id: string, userId: string, input: UpdateTask) {
    const now = this.clock();
    await this.requireCreator(id, userId);
    validateDueAt(input.dueAt, now);
    return presentTask(await this.tasks.update(id, userId, input), now);
  }

  async remove(id: string, userId: string) {
    await this.requireCreator(id, userId);
    await this.tasks.update(id, userId, { deletedAt: this.clock() });
  }

  async assign(id: string, userId: string, assigneeId: string) {
    await this.requireCreator(id, userId);
    const task = await this.tasks.update(id, userId, { assigneeId });
    return presentTask(task, this.clock());
  }

  async assigned(userId: string) {
    const now = this.clock();
    return (await this.tasks.assigned(userId)).map(task => presentTask(task, now));
  }

  async overdue(userId: string) {
    const now = this.clock();
    return (await this.tasks.overdue(userId, now)).map(task => presentTask(task, now));
  }
}
