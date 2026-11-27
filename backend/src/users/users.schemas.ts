import { z } from 'zod';

export const emailSchema = z.string().trim().pipe(z.email()).transform(email => email.toLowerCase());

export const registrationSchema = z.strictObject({
  name: z.string().trim().min(1),
  email: emailSchema,
  password: z.string().refine(value => Array.from(value).length >= 8, 'PASSWORD_TOO_SHORT'),
});

export type Registration = z.infer<typeof registrationSchema>;
