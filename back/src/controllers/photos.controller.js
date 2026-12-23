import { pool } from "../config/db.js";
import {
  uploadBufferToCloudinary,
  getSignedPhotoUrl,
  deletePrivatePhoto,
} from "../config/cloudinary.js";
import { isRealJpegBuffer } from "../middlewares/upload.middleware.js";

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

export const uploadPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Falta adjuntar una imagen JPG/JPEG" });
    }
    if (!isRealJpegBuffer(req.file.buffer)) {
      return res.status(400).json({ error: "El archivo no es un JPEG válido" });
    }

    const description = req.body.description?.trim() || null;
    const isFavorite = req.body.is_favorite === "true";

    const cloudResult = await uploadBufferToCloudinary(req.file.buffer);

    const { rows } = await pool.query(
      `INSERT INTO photos (user_id, storage_public_id, description, is_favorite)
       VALUES ($1, $2, $3, $4)
       RETURNING id, description, is_favorite, created_at`,
      [req.user.id, cloudResult.public_id, description, isFavorite]
    );

    res.status(201).json({
      ...rows[0],
      uploaded_by: req.user.username,
      url: getSignedPhotoUrl(cloudResult.public_id),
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
