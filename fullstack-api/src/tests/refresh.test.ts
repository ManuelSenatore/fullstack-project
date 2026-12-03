import { describe, it, expect, beforeAll, afterAll } from "vitest";

import request from "supertest";
import argon2 from "argon2";
import { randomUUID } from "node:crypto";

import app from "../app.js";
import { pool } from "../config/database.js";
import { hashRefreshToken } from "../utils/refreshToken.js";

type TestUser = {
  id: number;
  name: string;
  email: string;
};

describe("Refresh Token - Integration Tests", () => {
  let testUser: TestUser;

  const password = "PasswordDiTest123!";

  // Recupera il cookie refreshToken dalla risposta
  const getRefreshCookie = (
    setCookieHeader: string | string[] | undefined,
  ): string => {
    const cookies = Array.isArray(setCookieHeader)
      ? setCookieHeader
      : setCookieHeader
        ? [setCookieHeader]
        : [];

    const refreshCookie = cookies.find((cookie) =>
      cookie.startsWith("refreshToken="),
    );

    if (!refreshCookie) {
      throw new Error("Refresh token cookie not found");
    }

    return refreshCookie.split(";")[0]!;
  };

  // Effettua il login e restituisce la risposta
  const login = async () => {
    return request(app).post("/api/auth/login").send({
      email: testUser.email,
      password,
    });
  };

  beforeAll(async () => {
    // Impedisce di usare il database di sviluppo
    if (process.env.DB_NAME !== "fullstack_test_db") {
      throw new Error("Wrong test database configured");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    const dbResult = await pool.query<{
      database: string;
    }>("SELECT current_database() AS database");

    if (dbResult.rows[0]?.database !== "fullstack_test_db") {
      throw new Error("Connected to the wrong database");
    }

    const email = `refresh-${randomUUID()}@example.com`;

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const result = await pool.query<TestUser>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      ["Refresh Test User", email, passwordHash],
    );

    const user = result.rows[0];

    if (!user) {
      throw new Error("Failed to create test user");
    }

    testUser = user;
  });

  afterAll(async () => {
    try {
      if (testUser) {
        // ON DELETE CASCADE elimina anche i refresh token
        await pool.query("DELETE FROM users WHERE id = $1", [testUser.id]);
      }
    } finally {
      await pool.end();
    }
  });

  // TEST 1 - LOGIN
  it("Login restituisce accessToken e cookie HttpOnly", async () => {
    const response = await login();

    expect(response.status).toBe(200);

    expect(response.body).toHaveProperty("accessToken");
    expect(typeof response.body.accessToken).toBe("string");

    expect(response.body.user.id).toBe(testUser.id);

    expect(response.body).not.toHaveProperty("refreshToken");

    const cookie = getRefreshCookie(response.headers["set-cookie"]);

    expect(cookie).toMatch(/^refreshToken=.+/);

    const setCookieHeader = response.headers["set-cookie"];
    const cookieHeaders = Array.isArray(setCookieHeader)
      ? setCookieHeader
      : setCookieHeader
        ? [setCookieHeader]
        : [];

    const refreshSetCookie = cookieHeaders.find((value) =>
      value.startsWith("refreshToken="),
    );

    expect(refreshSetCookie).toMatch(/HttpOnly/i);
    expect(refreshSetCookie).toMatch(/SameSite=Strict/i);
    expect(refreshSetCookie).toMatch(/Path=\/api\/auth/i);
  });

  // TEST 2 - REFRESH
  it("Refresh valido genera nuovi token", async () => {
    const loginResponse = await login();

    expect(loginResponse.status).toBe(200);

    const oldCookie = getRefreshCookie(loginResponse.headers["set-cookie"]);

    const response = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", oldCookie);

    expect(response.status).toBe(200);

    expect(response.body).toHaveProperty("accessToken");
    expect(typeof response.body.accessToken).toBe("string");

    expect(response.body).not.toHaveProperty("refreshToken");

    const newCookie = getRefreshCookie(response.headers["set-cookie"]);

    expect(newCookie).not.toBe(oldCookie);
  });

  // TEST 3 - ROTAZIONE
  it("Il vecchio refresh token non può essere riutilizzato", async () => {
    const loginResponse = await login();

    const oldCookie = getRefreshCookie(loginResponse.headers["set-cookie"]);

    // Prima richiesta: consuma il vecchio token
    const firstRefresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", oldCookie);

    expect(firstRefresh.status).toBe(200);

    // Seconda richiesta: tenta di riutilizzarlo
    const secondRefresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", oldCookie);

    expect(secondRefresh.status).toBe(401);
  });

  // TEST 4 - LOGOUT
  it("Logout revoca la sessione e cancella il cookie", async () => {
    const loginResponse = await login();

    const cookie = getRefreshCookie(loginResponse.headers["set-cookie"]);

    const rawToken = cookie.substring("refreshToken=".length);

    const tokenHash = hashRefreshToken(rawToken);

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", cookie);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");

    const setCookieHeader = response.headers["set-cookie"];
    const cookieHeaders = Array.isArray(setCookieHeader)
      ? setCookieHeader
      : setCookieHeader
        ? [setCookieHeader]
        : [];

    const clearedCookie = cookieHeaders.find((value) =>
      value.startsWith("refreshToken="),
    );

    expect(clearedCookie).toBeDefined();
    expect(clearedCookie).toMatch(/Expires=/i);

    // Verifica la revoca direttamente in PostgreSQL
    const result = await pool.query(
      `SELECT id
       FROM refresh_tokens
       WHERE token_hash = $1`,
      [tokenHash],
    );

    expect(result.rows).toHaveLength(0);
  });

  // TEST 5 - TOKEN REVOCATO
  it("Un refresh token revocato restituisce 401", async () => {
    const loginResponse = await login();

    const cookie = getRefreshCookie(loginResponse.headers["set-cookie"]);

    const logoutResponse = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", cookie);

    expect(logoutResponse.status).toBe(204);

    // Riutilizza intenzionalmente il cookie revocato
    const refreshResponse = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookie);

    expect(refreshResponse.status).toBe(401);
  });
});
