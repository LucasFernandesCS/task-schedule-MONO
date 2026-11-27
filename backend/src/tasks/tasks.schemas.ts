import { z } from 'zod';
import { TaskStatus } from '@prisma/client';

export const idSchema = z.uuid();
const dueAt = z.iso.datetime({ offset: true })
  .refine(value => !/\.\d{4}/.test(value), 'Use precisão de milissegundos.')
  .transform(value => new Date(value))
  .refine(value => Number.isFinite(value.getTime()));

export const createTaskSchema = z.strictObject({
  title: z.string().trim().min(1),
  description: z.string().optional(),
  dueAt: dueAt.optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({ status: z.enum(TaskStatus).optional() })
  .refine(data => Object.keys(data).length > 0, 'Informe um campo para edição.');

export const assignmentSchema = z.strictObject({ assigneeId: idSchema });

export type CreateTask = z.infer<typeof createTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;
