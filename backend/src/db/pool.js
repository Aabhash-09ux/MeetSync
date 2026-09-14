import pg from "pg";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

// Neon requires SSL. The pool is shared across the whole server process.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => {
  console.error("Unexpected Postgres pool error", err);
});

export const query = (text, params) => pool.query(text, params);
