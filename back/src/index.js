import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import multer from "multer";
import "dotenv/config";

import authRoutes from "./routes/auth.routes.js";
import photosRoutes from "./routes/photos.routes.js";
import postsRoutes from "./routes/posts.routes.js";

const app = express();

// Necesario detrás del proxy de Render / Railway para cookies Secure
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/photos", photosRoutes);
app.use("/api/posts", postsRoutes);

// Manejo centralizado de errores (incluye Multer)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "La foto supera el límite de 10 MB" });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err.message?.includes("JPG o JPEG")) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Digital Love API corriendo en puerto ${PORT}`);
});
