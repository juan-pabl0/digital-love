import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import {
  uploadAvatarToCloudinary,
  getSignedAvatarUrl,
  deletePrivatePhoto,
} from "../config/cloudinary.js";
import { isRealImageBuffer } from "../middlewares/upload.middleware.js";

const isVercel = Boolean(process.env.VERCEL);
const isProd = process.env.NODE_ENV === "production" || isVercel;

const baseCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd && !isVercel ? "none" : "lax",
};

const cookieOptions = {
  ...baseCookieOptions,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 días
};

const formatUser = (row) => ({
  id: row.id,
  username: row.username,
  avatar_url: getSignedAvatarUrl(row.avatar_public_id),
});

export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Ingresá usuario y contraseña" });
    }

    const { rows } = await pool.query(
      "SELECT id, username, password_hash, avatar_public_id FROM users WHERE LOWER(username) = LOWER($1)",
      [username.trim()]
    );

    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Credenciales incorrectas" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, cookieOptions);
    res.json({ user: formatUser(user) });
  } catch (err) {
    next(err);
  }
};

export const logout = (_req, res) => {
  res.clearCookie("token", baseCookieOptions);
  res.json({ ok: true });
};

export const me = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, username, avatar_public_id FROM users WHERE id = $1",
      [req.user.id]
    );
    if (!rows[0]) {
      return res.status(401).json({ error: "Sesión inválida" });
    }
    res.json({ user: formatUser(rows[0]) });
  } catch (err) {
    next(err);
  }
};

export const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Falta adjuntar una imagen JPG, PNG o WebP" });
    }
    if (!isRealImageBuffer(req.file.buffer)) {
      return res.status(400).json({ error: "El archivo no es una imagen válida" });
    }

    const current = await pool.query(
      "SELECT avatar_public_id FROM users WHERE id = $1",
      [req.user.id]
    );
    const previousPublicId = current.rows[0]?.avatar_public_id;

    const cloudResult = await uploadAvatarToCloudinary(req.file.buffer);

    const { rows } = await pool.query(
      `UPDATE users
       SET avatar_public_id = $1
       WHERE id = $2
       RETURNING id, username, avatar_public_id`,
      [cloudResult.public_id, req.user.id]
    );

    if (previousPublicId && previousPublicId !== cloudResult.public_id) {
      deletePrivatePhoto(previousPublicId).catch(() => {});
    }

    res.json({ user: formatUser(rows[0]) });
  } catch (err) {
    next(err);
  }
};

export const deleteAvatar = async (req, res, next) => {
  try {
    const current = await pool.query(
      "SELECT avatar_public_id FROM users WHERE id = $1",
      [req.user.id]
    );
    const previousPublicId = current.rows[0]?.avatar_public_id;

    const { rows } = await pool.query(
      `UPDATE users
       SET avatar_public_id = NULL
       WHERE id = $1
       RETURNING id, username, avatar_public_id`,
      [req.user.id]
    );

    if (previousPublicId) {
      deletePrivatePhoto(previousPublicId).catch(() => {});
    }

    res.json({ user: formatUser(rows[0]) });
  } catch (err) {
    next(err);
  }
};
