import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import multer from "multer";
import "dotenv/config";

import authRoutes from "./routes/auth.routes.js";
import photosRoutes from "./routes/photos.routes.js";
import postsRoutes from "./routes/posts.routes.js";
import musicRoutes from "./routes/music.routes.js";
import aboutRoutes from "./routes/about.routes.js";
import { pool } from "./config/db.js";

const app = express();

// Necesario detrás del proxy de Vercel / Render / Railway para cookies Secure
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors((req, cb) => {
    const origin = req.header("Origin");
    const host = req.header("x-forwarded-host") || req.header("host");
    const proto = req.header("x-forwarded-proto") || "https";
    const sameOrigin = Boolean(origin && host && origin === `${proto}://${host}`);
    const configured = process.env.FRONTEND_URL?.replace(/\/$/, "");
    const allowed = !origin || sameOrigin || (configured && origin === configured);
    cb(null, { origin: Boolean(allowed), credentials: true });
  })
);
app.use(express.json());
app.use(cookieParser());

let schemaPromise;
const ensureSchema = () => {
  if (!schemaPromise) {
    schemaPromise = pool
      .query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_public_id TEXT;

        CREATE TABLE IF NOT EXISTS music_items (
          id          SERIAL PRIMARY KEY,
          user_id     INT REFERENCES users(id) NOT NULL,
          kind        VARCHAR(16) NOT NULL CHECK (kind IN ('playlist', 'track')),
          spotify_id  VARCHAR(64) NOT NULL,
          note        TEXT,
          created_at  TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS about_content (
          id         INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
          content    TEXT NOT NULL DEFAULT '',
          updated_by INT REFERENCES users(id),
          updated_at TIMESTAMP DEFAULT NOW()
        );
      `)
      .catch((err) => {
        schemaPromise = null;
        console.error("No se pudo asegurar el esquema inicial:", err.message);
      });
  }
  return schemaPromise;
};

app.use(async (_req, _res, next) => {
  await ensureSchema();
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/photos", photosRoutes);
app.use("/api/posts", postsRoutes);
app.use("/api/music", musicRoutes);
app.use("/api/about", aboutRoutes);

// Manejo centralizado de errores (incluye Multer)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      const msg =
        err.field === "avatar"
          ? "La foto de perfil supera el límite de 4 MB"
          : "La foto supera el límite de 10 MB";
      return res.status(400).json({ error: msg });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err.status === 400 || err.message?.includes("JPG o JPEG")) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 4000;
  ensureSchema().finally(() => {
    app.listen(PORT, () => {
      console.log(`Digital Love API corriendo en puerto ${PORT}`);
    });
  });
}

export default app;
