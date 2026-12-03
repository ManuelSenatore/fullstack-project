
import { z } from "zod";

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(12),
});

export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export type RegisterData = z.infer<typeof registerSchema>;
export type LoginData = z.infer<typeof loginSchema>;