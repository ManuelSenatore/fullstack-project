import { pool } from "../config/database.js";
import {
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/refreshToken.js";

export const createRefreshToken = async (userId: number): Promise<string> => {
  // 1. Genera il refresh token
  const refreshToken = generateRefreshToken();
  // 2. Calcola il suo hash
  const tokenHash = hashRefreshToken(refreshToken);
  // 3. Calcola la scadenza a 7 giorni
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 giorni in millisecondi
  // 4. Inserisci user_id, token_hash ed expires_at
  await pool.query(
    "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
    [userId, tokenHash, expiresAt],
  );
  // 5. Restituisci il token originale
  return refreshToken;
};

export type RefreshTokenRecord = {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
};

export const findValidRefreshToken = async (
  token: string,
): Promise<RefreshTokenRecord | undefined> => {
  // 1. Calcola l'hash del token
  const tokenHash = hashRefreshToken(token);
  // 2. Cerca la sessione non scaduta in PostgreSQL
  const { rows } = await pool.query<RefreshTokenRecord>(
    `SELECT id, user_id, token_hash, expires_at, created_at
   FROM refresh_tokens
   WHERE token_hash = $1
     AND expires_at > NOW()`,
    [tokenHash],
  );
  // 3. Restituisci la riga trovata oppure undefined
  return rows[0];
};

type DeletedToken = {
  user_id: number;
};

export const rotateRefreshToken = async (
  token: string,
): Promise<{ userId: number; refreshToken: string } | undefined> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Calcola l'hash del vecchio token
    const tokenHash = hashRefreshToken(token);

    // 2. Consuma il vecchio token in modo atomico
    const result = await client.query<DeletedToken>(
      `DELETE FROM refresh_tokens
       WHERE token_hash = $1
         AND expires_at > NOW()
       RETURNING user_id`,
      [tokenHash],
    );

    const oldToken = result.rows[0];

    // 3. Token inesistente, scaduto o già utilizzato
    if (!oldToken) {
      await client.query("ROLLBACK");
      return undefined;
    }

    // 4. Genera un nuovo refresh token
    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);

    // 5. Calcola la scadenza a 7 giorni
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    );

    // 6. Salva il nuovo hash nella stessa transazione
    await client.query(
      `INSERT INTO refresh_tokens
         (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [oldToken.user_id, newTokenHash, expiresAt],
    );

    // 7. Conferma entrambe le operazioni
    await client.query("COMMIT");

    // 8. Restituisce il nuovo token originale
    return {
      userId: oldToken.user_id,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const revokeRefreshToken = async (
  token: string,
): Promise<void> => {
  // Calcola hashRefreshToken(token)
  const tokenHash = hashRefreshToken(token);
  // Elimina la sessione con una DELETE parametrizzata
  await pool.query(
    `DELETE FROM refresh_tokens
     WHERE token_hash = $1`,
    [tokenHash]
  );
};
