import { z } from "zod";
export const authSchema = (signup: boolean) =>
  z.object({
    name: z
      .string()
      .trim()
      .refine((s) => !signup || !!s, "Informe seu nome."),
    email: z.email("Informe um e-mail válido."),
    password: z
      .string()
      .min(1, "Informe sua senha.")
      .refine(
        (s) => !signup || [...s].length >= 8,
        "Use pelo menos 8 caracteres.",
      ),
  });
export const titleSchema = z.string().trim().min(1, "Informe um título.");
export const assigneeSchema = z.uuid("Informe um UUID válido.");
