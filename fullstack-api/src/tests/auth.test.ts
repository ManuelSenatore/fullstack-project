import { describe, it, expect, beforeAll, afterAll } from "vitest";

import request from "supertest";
import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";

import app from "../app.js";
import { pool } from "../config/database.js";
import { generateAccessToken } from "../utils/jwt.js";

type TestUser = {
  id: number;
  name: string;
  email: string;
};

describe("JWT Authentication & Authorization", () => {
  let user1: TestUser;
  let user2: TestUser;

  const createdIds: number[] = [];

  const password = "PasswordDiTest123!";

  const createTestUser = async (name: string): Promise<TestUser> => {
    const email = `test-${randomUUID()}@example.com`;

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const result = await pool.query<TestUser>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name, email, passwordHash],
    );

    const user = result.rows[0];

    if (!user) {
      throw new Error("Test user creation failed");
    }

    createdIds.push(user.id);

    return user;
  };

  beforeAll(async () => {
    // Protezione contro modifiche al DB di sviluppo
    if (process.env.DB_NAME !== "fullstack_test_db") {
      throw new Error("Wrong test database configured");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    const dbCheck = await pool.query<{
      database: string;
    }>("SELECT current_database() AS database");

    if (dbCheck.rows[0]?.database !== "fullstack_test_db") {
      throw new Error("Connected to the wrong database");
    }

    user1 = await createTestUser("Test User One");
    user2 = await createTestUser("Test User Two");
  });

  afterAll(async () => {
    try {
      if (createdIds.length > 0) {
        await pool.query("DELETE FROM users WHERE id = ANY($1::int[])", [
          createdIds,
        ]);
      }
    } finally {
      await pool.end();
    }
  });

  // TEST 1
  it("GET /api/users senza JWT restituisce 401", async () => {
    const response = await request(app).get("/api/users");

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty("message");
  });

  // TEST 2
  it("GET /api/users con JWT invalido restituisce 401", async () => {
    const response = await request(app)
      .get("/api/users")
      .set("Authorization", "Bearer token-non-valido");

    expect(response.status).toBe(401);
  });

  // TEST 3
  it("GET /api/users con JWT valido restituisce 200", async () => {
    const token = generateAccessToken(user1.id);

    const response = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    for (const user of response.body) {
      expect(user).not.toHaveProperty("password_hash");
      expect(user).not.toHaveProperty("password");
    }
  });

  // TEST 4
  it("GET /api/users/:id non espone password_hash", async () => {
    const token = generateAccessToken(user1.id);

    const response = await request(app)
      .get(`/api/users/${user1.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(user1.id);
    expect(response.body).not.toHaveProperty("password_hash");
  });

  // TEST 5
  it("PUT su un altro account restituisce 403", async () => {
    const token = generateAccessToken(user1.id);

    const response = await request(app)
      .put(`/api/users/${user2.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Modified User",
        email: user2.email,
      });

    expect(response.status).toBe(403);

    const result = await pool.query<TestUser>(
      "SELECT id, name, email FROM users WHERE id = $1",
      [user2.id],
    );

    expect(result.rows[0]?.name).toBe(user2.name);
  });

  // TEST 6
  it("DELETE su un altro account restituisce 403", async () => {
    const token = generateAccessToken(user1.id);

    const response = await request(app)
      .delete(`/api/users/${user2.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);

    const result = await pool.query("SELECT id FROM users WHERE id = $1", [
      user2.id,
    ]);

    expect(result.rows).toHaveLength(1);
  });

  // TEST 7
  it("PUT sul proprio account restituisce 200", async () => {
    const token = generateAccessToken(user1.id);

    const response = await request(app)
      .put(`/api/users/${user1.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Updated Test User",
        email: user1.email,
      });

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(user1.id);
    expect(response.body.name).toBe("Updated Test User");
    expect(response.body).not.toHaveProperty("password_hash");
  });

  // TEST 8
  it("DELETE del proprio account restituisce 204", async () => {
    const userToDelete = await createTestUser("User To Delete");

    const token = generateAccessToken(userToDelete.id);

    const response = await request(app)
      .delete(`/api/users/${userToDelete.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");

    const result = await pool.query("SELECT id FROM users WHERE id = $1", [
      userToDelete.id,
    ]);

    expect(result.rows).toHaveLength(0);
  });

  it("GET /api/users con JWT scaduto restituisce 401", async () => {
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not defined");
    }

    // Genera un token scaduto 10 secondi fa
    const expiredToken = jwt.sign({ sub: String(user1.id) }, jwtSecret, {
      algorithm: "HS256",
      expiresIn: -10,
    });

    // Esegue una richiesta con il token scaduto
    const response = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${expiredToken}`);

    // Il backend deve rifiutare il token
    expect(response.status).toBe(401);

    expect(response.body).toHaveProperty("message");
  });
});
