import { Task } from '@prisma/client';
import { DomainError } from '../shared/errors';

export function validateDueAt(dueAt: Date | undefined, now: Date) {
  if (dueAt && dueAt < now) throw new DomainError('PAST_DUE_DATE');
}

export function presentTask(task: Task, now: Date) {
  const { id, creatorId, assigneeId, title, description, status, dueAt } = task;
  const overdue = dueAt !== null && dueAt < now && status !== 'DONE';
  return { id, creatorId, assigneeId, title, description, status, dueAt, overdue };
}
