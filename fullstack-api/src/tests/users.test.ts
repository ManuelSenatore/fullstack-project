import { randomUUID } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import { pool } from "../config/database.js";
import type { User } from "../types/user.js";

// Verifica di sicurezza prima di ogni operazione
beforeAll(async () => {
  if (process.env.DB_NAME !== "fullstack_test_db") {
    throw new Error("Configurazione database di test non valida");
  }

  const result = await pool.query<{ current_database: string }>(
    "SELECT current_database()",
  );

  expect(result.rows[0]?.current_database).toBe("fullstack_test_db");
});

// TEST 1: GET tutti gli utenti
test("GET /api/users restituisce gli utenti", async () => {
  const response = await request(app).get("/api/users");

  expect(response.status).toBe(200);
  expect(Array.isArray(response.body)).toBe(true);
});

// TEST 2: verifica connessione
test("La connessione utilizza il database di test", async () => {
  const result = await pool.query<{ current_database: string }>(
    "SELECT current_database()",
  );

  expect(result.rows[0]?.current_database).toBe("fullstack_test_db");
});

// TEST 3: POST crea un utente
test("POST /api/users crea un utente nel database", async () => {
  const email = `test-${randomUUID()}@example.com`;

  try {
    const response = await request(app).post("/api/users").send({
      name: "Test User",
      email,
    });

    expect(response.status).toBe(201);
    expect(typeof response.body.id).toBe("number");
    expect(response.body.name).toBe("Test User");
    expect(response.body.email).toBe(email);

    const dbResponse = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email],
    );

    expect(dbResponse.rows).toHaveLength(1);
    expect(dbResponse.rows[0].id).toBe(response.body.id);
    expect(dbResponse.rows[0].name).toBe("Test User");
    expect(dbResponse.rows[0].email).toBe(email);
  } finally {
    await pool.query("DELETE FROM users WHERE email = $1", [email]);
  }
});

// TEST 4: POST email duplicata
test("POST /api/users restituisce 409 per email duplicata", async () => {
  const email = `duplicate-${randomUUID()}@example.com`;

  try {
    // Creazione del primo utente
    const firstResponse = await request(app).post("/api/users").send({
      name: "Mario Rossi",
      email,
    });

    expect(firstResponse.status).toBe(201);

    // Tentativo di creare un secondo utente
    const secondResponse = await request(app).post("/api/users").send({
      name: "Luca Bianchi",
      email,
    });

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.message).toBe("Email already exists");

    // Controllo sul database
    const result = await pool.query<{ count: string }>(
      "SELECT COUNT(*) FROM users WHERE email = $1",
      [email],
    );

    expect(Number(result.rows[0]?.count)).toBe(1);
  } finally {
    await pool.query("DELETE FROM users WHERE email = $1", [email]);
  }
});

test("PUT /api/users/:id aggiorna un utente", async () => {
  const originalEmail = `put-${randomUUID()}@example.com`;
  const updatedEmail = `updated-${randomUUID()}@example.com`;

  let userId: number | undefined;

  try {
    // 1. Creiamo l'utente
    const createResponse = await request(app).post("/api/users").send({
      name: "Mario Rossi",
      email: originalEmail,
    });

    expect(createResponse.status).toBe(201);

    userId = createResponse.body.id;
    expect(typeof userId).toBe("number");

    // 2. Aggiorniamo l'utente
    const updateResponse = await request(app).put(`/api/users/${userId}`).send({
      name: "Mario Esposito",
      email: updatedEmail,
    });

    // 3. Verifichiamo la risposta HTTP
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.id).toBe(userId);
    expect(updateResponse.body.name).toBe("Mario Esposito");
    expect(updateResponse.body.email).toBe(updatedEmail);

    // 4. Verifichiamo i dati in PostgreSQL
    const dbResult = await pool.query<User>(
      "SELECT * FROM users WHERE id = $1",
      [userId],
    );

    expect(dbResult.rows).toHaveLength(1);
    expect(dbResult.rows[0]?.name).toBe("Mario Esposito");
    expect(dbResult.rows[0]?.email).toBe(updatedEmail);
  } finally {
    // 5. Pulizia anche se un'assertion fallisce
    await pool.query("DELETE FROM users WHERE email = ANY($1::text[])", [
      [originalEmail, updatedEmail],
    ]);
  }
});

test("DELETE /api/users/:id elimina un utente", async () => {
  const email = `delete-${randomUUID()}@example.com`;

  try {
    // 1. Creiamo l'utente
    const createResponse = await request(app).post("/api/users").send({
      name: "Utente da eliminare",
      email,
    });

    expect(createResponse.status).toBe(201);

    const userId = createResponse.body.id;
    expect(typeof userId).toBe("number");

    // 2. Eliminiamo l'utente tramite API
    const deleteResponse = await request(app).delete(`/api/users/${userId}`);

    // 3. Verifichiamo lo status e il body
    expect(deleteResponse.status).toBe(204);
    expect(deleteResponse.text).toBe("");

    // 4. Verifichiamo che non esista nel database
    const dbResult = await pool.query<User>(
      "SELECT * FROM users WHERE id = $1",
      [userId],
    );

    expect(dbResult.rows).toHaveLength(0);

    // 5. Verifichiamo il comportamento della GET
    const getResponse = await request(app).get(`/api/users/${userId}`);

    expect(getResponse.status).toBe(404);
  } finally {
    // Pulizia di sicurezza
    await pool.query("DELETE FROM users WHERE email = $1", [email]);
  }
});

// Chiudi il pool al termine dei test
afterAll(async () => {
  await pool.end();
});
