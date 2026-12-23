import { pool } from "../config/db.js";

export const getPosts = async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.id,
        p.content,
        p.created_at,
        u.username AS author,
        COALESCE(
          json_agg(
            json_build_object(
              'id', r.id,
              'content', r.content,
              'created_at', r.created_at,
              'author', ru.username
            ) ORDER BY r.created_at ASC
          ) FILTER (WHERE r.id IS NOT NULL),
          '[]'
        ) AS replies
      FROM posts p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN replies r ON r.post_id = p.id
      LEFT JOIN users ru ON ru.id = r.user_id
      GROUP BY p.id, u.username
      ORDER BY p.created_at DESC
    `);

    res.json(rows);
  } catch (err) {
    next(err);
  }
};

export const createPost = async (req, res, next) => {
  try {
    const content = req.body.content?.trim();
    if (!content) {
      return res.status(400).json({ error: "El mensaje no puede estar vacío" });
    }

    const { rows } = await pool.query(
      `INSERT INTO posts (user_id, content)
       VALUES ($1, $2)
       RETURNING id, content, created_at`,
      [req.user.id, content]
    );

    res.status(201).json({
      ...rows[0],
      author: req.user.username,
      replies: [],
    });
  } catch (err) {
    next(err);
  }
};

export const createReply = async (req, res, next) => {
  try {
    const content = req.body.content?.trim();
    if (!content) {
      return res.status(400).json({ error: "La respuesta no puede estar vacía" });
    }

    const { rows } = await pool.query(
      `INSERT INTO replies (post_id, user_id, content)
       VALUES ($1, $2, $3)
       RETURNING id, post_id, content, created_at`,
      [req.params.postId, req.user.id, content]
    );

    res.status(201).json({
      ...rows[0],
      author: req.user.username,
    });
  } catch (err) {
    if (err.code === "23503") {
      return res.status(404).json({ error: "La carta no existe" });
    }
    next(err);
  }
};
