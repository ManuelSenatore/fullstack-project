
import type {
  Request,
  Response,
  NextFunction,
  ErrorRequestHandler,
} from "express";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error("Errore API:", error);

  if (res.headersSent) {
    return next(error);
  }

  if (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "23505"
  ) {
    res.status(409).json({
      message: "Email already exists",
    });
    return;
  }

  res.status(500).json({
    message: "Internal Server Error",
  });
};
