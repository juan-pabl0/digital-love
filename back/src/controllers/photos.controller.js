import { Readable } from "node:stream";
import { pool } from "../config/db.js";
import {
  uploadBufferToCloudinary,
  createSignedUploadParams,
  getSignedPhotoUrl,
  getSignedOriginalPhotoUrl,
  deletePrivatePhoto,
} from "../config/cloudinary.js";
import { isRealJpegBuffer } from "../middlewares/upload.middleware.js";

const buildPhotoFilename = (id, description) => {
  const slug = (description || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || `digital-love-${id}`}.jpg`;
};

export const getPhotos = async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.id,
        p.storage_public_id,
        p.description,
        p.is_favorite,
        p.created_at,
        u.username AS uploaded_by
      FROM photos p
      JOIN users u ON u.id = p.user_id
      ORDER BY p.created_at DESC
    `);

    const formatted = rows.map(({ storage_public_id, ...rest }) => ({
      ...rest,
      url: getSignedPhotoUrl(storage_public_id),
    }));

    res.json({
      favorites: formatted.filter((p) => p.is_favorite),
      others: formatted.filter((p) => !p.is_favorite),
    });
  } catch (err) {
    next(err);
  }
};

export const signPhotoUpload = (_req, res) => {
  res.json(createSignedUploadParams("digital-love"));
};

export const uploadPhoto = async (req, res, next) => {
  try {
    let publicId;

    if (req.file) {
      if (!isRealJpegBuffer(req.file.buffer)) {
        return res.status(400).json({ error: "El archivo no es un JPEG válido" });
      }
      const cloudResult = await uploadBufferToCloudinary(req.file.buffer);
      publicId = cloudResult.public_id;
    } else if (typeof req.body.storage_public_id === "string") {
      const candidate = req.body.storage_public_id.trim();
      if (!candidate.startsWith("digital-love/")) {
        return res.status(400).json({ error: "Identificador de foto inválido" });
      }
      publicId = candidate;
    } else {
      return res.status(400).json({ error: "Falta adjuntar una imagen JPG/JPEG" });
    }

    const description = req.body.description?.trim() || null;
    const isFavorite = req.body.is_favorite === true || req.body.is_favorite === "true";

    const { rows } = await pool.query(
      `INSERT INTO photos (user_id, storage_public_id, description, is_favorite)
       VALUES ($1, $2, $3, $4)
       RETURNING id, description, is_favorite, created_at`,
      [req.user.id, publicId, description, isFavorite]
    );

    res.status(201).json({
      ...rows[0],
      uploaded_by: req.user.username,
      url: getSignedPhotoUrl(publicId),
    });
  } catch (err) {
    next(err);
  }
};

export const toggleFavorite = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `UPDATE photos
       SET is_favorite = NOT is_favorite
       WHERE id = $1
       RETURNING id, is_favorite`,
      [req.params.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Foto no encontrada" });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

export const downloadPhoto = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, storage_public_id, description FROM photos WHERE id = $1",
      [req.params.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Foto no encontrada" });
    }

    const upstream = await fetch(getSignedOriginalPhotoUrl(rows[0].storage_public_id));
    if (!upstream.ok || !upstream.body) {
      return res.status(502).json({ error: "No se pudo descargar la foto desde Cloudinary" });
    }

    const filename = buildPhotoFilename(rows[0].id, rows[0].description);

    res.setHeader("Content-Type", upstream.headers.get("content-type") || "image/jpeg");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) res.setHeader("Content-Length", contentLength);

    Readable.fromWeb(upstream.body).pipe(res);
  } catch (err) {
    next(err);
  }
};

export const deletePhoto = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "DELETE FROM photos WHERE id = $1 RETURNING storage_public_id",
      [req.params.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Foto no encontrada" });
    }

    await deletePrivatePhoto(rows[0].storage_public_id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};
