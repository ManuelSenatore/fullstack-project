import type { Request, Response, NextFunction } from "express";
import type { AppLocals } from "../types/express.js";

export const authorizeUser = (
  req: Request,
  res: Response<unknown, AppLocals>,
  next: NextFunction,
) => {
  // Recupera i due ID
  const authUserId = res.locals.authUserId;
  const userId = res.locals.userId;
  // Se sono diversi, restituisci 403
  if (authUserId !== userId) {
    return res.status(403).json({
      message: "Forbidden",
    });
  }

  // Altrimenti chiama next()
  next();
};
