import argon2 from "argon2";
import { pool } from "../config/database.js";
import type { User } from "../types/user.js";

export const registerUser = async (
  name: string,
  email: string,
  password: string,
): Promise<User> => {
  // Generazione dell'hash
  const hashedPassword = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  // Inserimento nel database
  const result = await pool.query<User>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email`,
    [name, email, hashedPassword],
  );

  const newUser = result.rows[0];

  if (!newUser) {
    throw new Error("User registration failed");
  }

  return newUser;
};

type UserWithPassword = User & {
  password_hash: string | null;
};

export const loginUser = async (
  email: string,
  password: string,
): Promise<User | undefined> => {
  const result = await pool.query<UserWithPassword>(
    `SELECT id, name, email, password_hash
     FROM users
     WHERE email = $1`,
    [email],
  );

  const userWithPassword = result.rows[0];

  if (!userWithPassword?.password_hash) {
    return undefined;
  }

  const isMatch = await argon2.verify(
    userWithPassword.password_hash,
    password,
  );

  if (!isMatch) {
    return undefined;
  }

  return {
    id: userWithPassword.id,
    name: userWithPassword.name,
    email: userWithPassword.email,
  };
};
