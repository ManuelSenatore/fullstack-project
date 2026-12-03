
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  getAllUsers,
  getUserById,
  createUserInDatabase,
  updateUserInDatabase,
  deleteUserFromDatabase,
} from "../services/userServices.js";

import type { User } from "../types/user.js";
import type { UserLocals } from "../types/express.js";
import type { CreateUserData } from "../schemas/userSchema.js";

type ApiError = {
  message: string;
};

// GET /api/users
export const getUsers = async (
  req: Request,
  res: Response<User[] | ApiError>,
  next: NextFunction,
) => {
  try {
    const users = await getAllUsers();
    return res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};

// GET /api/users/:id
export const getUser = async (
  req: Request,
  res: Response<User | ApiError, UserLocals>,
  next: NextFunction,
) => {
  try {
    const userId = res.locals.userId;
    const user = await getUserById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

// POST /api/users
export const createUser = async (
  req: Request<{}, unknown, CreateUserData>,
  res: Response<User | ApiError>,
  next: NextFunction,
) => {
  try {
    const newUser = await createUserInDatabase(req.body);

    return res.status(201).json(newUser);
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/:id
export const updateUserController = async (
  req: Request<{}, unknown, CreateUserData>,
  res: Response<User | ApiError, UserLocals>,
  next: NextFunction,
) => {
  try {
    const userId = res.locals.userId;

    const updatedUser = await updateUserInDatabase(
      userId,
      req.body
    );

    if (!updatedUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json(updatedUser);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/users/:id
export const deleteUserController = async (
  req: Request,
  res: Response<void | ApiError, UserLocals>,
  next: NextFunction,
) => {
  try {
    const userId = res.locals.userId;
    const deletedUser = await deleteUserFromDatabase(userId);

    if (!deletedUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(204).end();
  } catch (error) {
    next(error);
  }
};
