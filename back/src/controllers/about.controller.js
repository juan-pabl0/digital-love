import { pool } from "../config/db.js";

export const getAbout = async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        a.content,
        a.updated_at,
        u.username AS updated_by
      FROM about_content a
      LEFT JOIN users u ON u.id = a.updated_by
      WHERE a.id = 1
    `);

    if (!rows[0]) {
      return res.json({ content: "", updated_by: null, updated_at: null });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};
