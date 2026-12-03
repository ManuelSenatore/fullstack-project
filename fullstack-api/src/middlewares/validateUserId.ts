import type { Request, Response, NextFunction } from "express";
import type { AppLocals } from "../types/express.js";

export const validateUserId = (
  req: Request,
  res: Response<any, AppLocals>,
  next: NextFunction,
) => {
  const rawId = req.params.id;

  if (typeof rawId !== "string" || !/^[1-9]\d*$/.test(rawId)) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  const userId = Number(rawId);

  if (!Number.isSafeInteger(userId)) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }
  res.locals.userId = userId;
  next();
};
