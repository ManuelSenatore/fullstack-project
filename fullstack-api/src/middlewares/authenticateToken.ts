
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";
import type { AppLocals } from "../types/express.js";

export const authenticateToken = (
  req: Request,
  res: Response<unknown, AppLocals>,
  next: NextFunction,
) => {
  // 1. Recupera l'header Authorization
  const authHeader = req.headers.authorization;

  // 2. Verifica il formato Bearer <token>
  const match = /^Bearer ([^\s]+)$/.exec(authHeader ?? "");

  if (!match) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  const token = match[1];

  if (!token) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  // 3. Verifica la configurazione
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    return next(new Error("JWT_SECRET is not defined"));
  }

  try {
    // 4. Verifica firma, algoritmo e scadenza
    const decoded = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"],
    });

    // 5. Verifica il claim sub
    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !/^[1-9]\d*$/.test(decoded.sub)
    ) {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    const userId = Number(decoded.sub);

    if (!Number.isSafeInteger(userId)) {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    // 6. Memorizza l'ID autenticato
    res.locals.authUserId = userId;

    // 7. Prosegue verso la route
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    next(error);
  }
};
