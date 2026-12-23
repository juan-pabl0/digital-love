import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

async function seed() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      username      VARCHAR(30) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at    TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS photos (
      id                SERIAL PRIMARY KEY,
      user_id           INT REFERENCES users(id) NOT NULL,
      storage_public_id TEXT NOT NULL,
      description       TEXT,
      is_favorite       BOOLEAN DEFAULT FALSE,
      created_at        TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS posts (
      id          SERIAL PRIMARY KEY,
      user_id     INT REFERENCES users(id) NOT NULL,
      content     TEXT NOT NULL,
      created_at  TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS replies (
      id          SERIAL PRIMARY KEY,
      post_id     INT REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
      user_id     INT REFERENCES users(id) NOT NULL,
      content     TEXT NOT NULL,
      created_at  TIMESTAMP DEFAULT NOW()
    );
  `);

  const accounts = [
    { username: "Juanpi", password: process.env.JUANPI_PASSWORD },
    { username: "Giu", password: process.env.GIU_PASSWORD },
  ];

  for (const acc of accounts) {
    if (!acc.password) throw new Error(`Falta definir password para ${acc.username}`);
    const hash = await bcrypt.hash(acc.password, 12);
    await pool.query(
      `INSERT INTO users (username, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (username) DO NOTHING`,
      [acc.username, hash]
    );
  }

  console.log("Tablas y cuentas Juanpi / Giu listas.");
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
