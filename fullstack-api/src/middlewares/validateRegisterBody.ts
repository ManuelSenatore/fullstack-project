import type { Request, Response, NextFunction } from "express";
import { registerSchema } from "../schemas/authSchema.js";

export const validateRegisterBody = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Valida il body con safeParse
  const result = registerSchema.safeParse(req.body);

  // Rispondi 400 se non valido
  if (!result.success) {
    return res.status(400).json({
      error: "Invalid request body",
      details: result.error.issues,
    });
  }

  // Salva i dati normalizzati
  req.body = result.data;

  // Chiama next()
  next();
};