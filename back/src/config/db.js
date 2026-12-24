import pg from "pg";
import "dotenv/config";

const { Pool, types } = pg;

// Neon guarda TIMESTAMP sin zona horaria en UTC: se interpreta como UTC
// para que el navegador lo muestre en la hora local correcta.
types.setTypeParser(1114, (value) => new Date(`${value}Z`));

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
