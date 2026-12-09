import { z } from "zod";

/** Identificador do usuário no Clerk (ex.: user_2abc...). */
export const clerkIdSchema = z.string().startsWith("user_");

/**
 * Dados do perfil que a aplicação aceita persistir. O formato do e-mail já é
 * garantido pelo Clerk; aqui validamos o contrato com o NOSSO banco
 * (tamanhos, nulos, tipos), não o processo de autenticação.
 */
export const userProfileSchema = z.object({
  clerkId: clerkIdSchema,
  email: z.email().max(320).transform((value) => value.toLowerCase()),
  name: z.string().trim().min(1).max(120).nullable(),
  imageUrl: z.url().max(2048).nullable(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;
