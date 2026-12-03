import type { Request, Response, NextFunction } from "express";
import { createUserSchema } from "../schemas/userSchema.js";
export const validateUserBody = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Recupera name ed email
  const validationResult = createUserSchema.safeParse(req.body);
  if (!validationResult.success) {
    return res.status(400).json({
      message: "Invalid user data",
      errors: validationResult.error.issues,
    });
  }
  req.body = validationResult.data;
  // Chiama next()
  next();
};
