import type { User, UpdateUserData } from "../types/user.js";
import { pool } from "../config/database.js";
import type { CreateUserData } from "../schemas/userSchema.js";

export const getAllUsers = async (): Promise<User[]> => {
  const result = await pool.query<User>(
    "SELECT id, name, email FROM users"
  );

  return result.rows;
};

export const getUserById = async (
  id: number
): Promise<User | undefined> => {
  const result = await pool.query<User>(
    "SELECT id, name, email FROM users WHERE id = $1",
    [id]
  );

  return result.rows[0];
};

export const createUserInDatabase = async (
  data: CreateUserData,
): Promise<User> => {
  const result = await pool.query<User>(
    `INSERT INTO users (name, email)
     VALUES ($1, $2)
     RETURNING *`,
    [data.name, data.email],
  );

  const newUser = result.rows[0];

  if (!newUser) {
    throw new Error("User not created");
  }

  return newUser;
};

export const updateUserInDatabase = async (
  id: number,
  updatedUser: CreateUserData,
): Promise<User | undefined> => {
  const result = await pool.query<User>(
    `UPDATE users
     SET name = $2, email = $3
     WHERE id = $1
     RETURNING id, name, email`,
    [id, updatedUser.name, updatedUser.email],
  );

  return result.rows[0];
};

export const deleteUserFromDatabase = async (
  id: number,
): Promise<User | undefined> => {
  const result = await pool.query<User>(
    `DELETE FROM users
     WHERE id = $1
     RETURNING id, name, email`,
    [id],
  );
  return result.rows[0];
};
