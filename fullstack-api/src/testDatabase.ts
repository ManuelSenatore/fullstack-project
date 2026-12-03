import { pool } from "./config/database.js";

const getUsersFromDatabase = async () => {
  try {
    const result = await pool.query("SELECT * FROM users");
    console.log("Utenti nel database:", result.rows);
  } catch (error) {
    console.error("Errore durante la query:", error);
  } finally {
    await pool.end();
  }
};

void getUsersFromDatabase();
