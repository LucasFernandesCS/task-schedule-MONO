import { Prisma, PrismaClient } from '@prisma/client';
import { DomainError } from '../shared/errors';
import { CreateTask, UpdateTask } from './tasks.schemas';

export class TasksRepository {
  constructor(private readonly db: PrismaClient) {}

  create(creatorId: string, input: CreateTask) {
    return this.db.task.create({ data: { creatorId, ...input } });
  }

  activeOwner(id: string) {
    return this.db.task.findUnique({ where: { id, deletedAt: null }, select: { creatorId: true } });
  }

  // Repeat the visibility and ownership predicates at the write to handle concurrent deletion.
  async update(id: string, creatorId: string, data: UpdateTask | { assigneeId: string } | { deletedAt: Date }) {
    try {
      return await this.db.task.update({ where: { id, creatorId, deletedAt: null }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') throw new DomainError('TASK_NOT_FOUND');
        if (error.code === 'P2003' && 'assigneeId' in data) throw new DomainError('ASSIGNEE_NOT_FOUND');
      }
      throw error;
    }
  }

  assigned(userId: string) {
    return this.db.task.findMany({ where: { deletedAt: null, assigneeId: userId }, orderBy: { id: 'asc' } });
  }

  overdue(userId: string, now: Date) {
    return this.db.task.findMany({
      where: {
        deletedAt: null,
        OR: [{ creatorId: userId }, { assigneeId: userId }],
        dueAt: { lt: now },
        status: { not: 'DONE' },
      },
      orderBy: { id: 'asc' },
    });
  }
}
