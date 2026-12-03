
import { z } from "zod";

export const createUserSchema = z.strictObject({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
});

export type CreateUserData = z.infer<typeof createUserSchema>;