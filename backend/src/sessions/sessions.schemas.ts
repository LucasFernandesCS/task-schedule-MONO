import { z } from 'zod';
import { emailSchema } from '../users/users.schemas';

export const loginSchema = z.strictObject({ email: emailSchema, password: z.string().min(1) });
