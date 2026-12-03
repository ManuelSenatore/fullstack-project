import type { Request, Response, NextFunction } from "express";

import type { LoginData, RegisterData } from "../schemas/authSchema.js";
import type { User } from "../types/user.js";
import { loginUser, registerUser } from "../services/authServices.js";
import { generateAccessToken } from "../utils/jwt.js";
import type { AppLocals } from "../types/express.js";
import { getUserById } from "../services/userServices.js";
import { createRefreshToken, revokeRefreshToken } from "../services/refreshTokenServices.js";
import { rotateRefreshToken } from "../services/refreshTokenServices.js";

export const registerController = async (
  req: Request<{}, unknown, RegisterData>,
  res: Response<User>,
  next: NextFunction,
) => {
  try {
    const { name, email, password } = req.body;

    const user = await registerUser(name, email, password);

    return res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};

type LoginError = {
  message: string;
};

type LoginResponse = {
  user: User;
  accessToken: string;
};

export const loginController = async (
  req: Request<{}, unknown, LoginData>,
  res: Response<LoginResponse | LoginError>,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;

    const user = await loginUser(email, password);

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const accessToken = generateAccessToken(user.id);
    const refreshToken = await createRefreshToken(user.id);
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });
    return res.status(200).json({
      user,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const meController = async (
  req: Request,
  res: Response<User | { message: string }, AppLocals>,
  next: NextFunction,
) => {
  try {
    const authUserId = res.locals.authUserId;

    const user = await getUserById(authUserId);

    if (!user) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    return res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

export const refreshController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // 1. Recupera refreshToken da req.cookies
    const refreshToken = req.cookies?.refreshToken;
    // 2. Se manca o non è una stringa, restituisci 401
    if (!refreshToken || typeof refreshToken !== "string") {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }
    // 3. Chiama rotateRefreshToken()
    const refreshResult = await rotateRefreshToken(refreshToken);
    // 4. Se la rotazione fallisce, restituisci 401
    if (!refreshResult) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }
    // 5. Genera un nuovo access token
    const accessToken = generateAccessToken(refreshResult.userId);
    // 6. Imposta il nuovo cookie HttpOnly di 7 giorni
    res.cookie("refreshToken", refreshResult.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });
    // 7. Restituisci 200 con { accessToken }
    return res.status(200).json({
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

export const logoutController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Recupera il cookie
    const refreshToken = req.cookies?.refreshToken;
    // Revoca il token se presente
    if (refreshToken && typeof refreshToken === "string") {
      await revokeRefreshToken(refreshToken);
    }
    // Cancella il cookie con clearCookie()
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/auth",
    });
    // Restituisci 204
    return res.status(204).end();
  } catch (error) {
    next(error);
  }
};