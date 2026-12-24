import { pool } from "../config/db.js";
import { getSignedAvatarUrl } from "../config/cloudinary.js";

const getUserAvatarUrl = async (userId) => {
  const { rows } = await pool.query(
    "SELECT avatar_public_id FROM users WHERE id = $1",
    [userId]
  );
  return getSignedAvatarUrl(rows[0]?.avatar_public_id);
};

export const getPosts = async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.id,
        p.content,
        p.created_at,
        u.username AS author,
        u.avatar_public_id AS author_avatar_id,
        COALESCE(
          json_agg(
            json_build_object(
              'id', r.id,
              'content', r.content,
              'created_at', r.created_at,
              'author', ru.username,
              'author_avatar_id', ru.avatar_public_id
            ) ORDER BY r.created_at ASC
          ) FILTER (WHERE r.id IS NOT NULL),
          '[]'
        ) AS replies
      FROM posts p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN replies r ON r.post_id = p.id
      LEFT JOIN users ru ON ru.id = r.user_id
      GROUP BY p.id, u.username, u.avatar_public_id
      ORDER BY p.created_at DESC
    `);

    const formatted = rows.map(({ author_avatar_id, replies, ...post }) => ({
      ...post,
      author_avatar: getSignedAvatarUrl(author_avatar_id),
      replies: replies.map(({ author_avatar_id: replyAvatarId, ...reply }) => ({
        ...reply,
        author_avatar: getSignedAvatarUrl(replyAvatarId),
      })),
    }));

    res.json(formatted);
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

    const [{ rows }, authorAvatar] = await Promise.all([
      pool.query(
        `INSERT INTO posts (user_id, content)
         VALUES ($1, $2)
         RETURNING id, content, created_at`,
        [req.user.id, content]
      ),
      getUserAvatarUrl(req.user.id),
    ]);

    res.status(201).json({
      ...rows[0],
      author: req.user.username,
      author_avatar: authorAvatar,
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

    const [{ rows }, authorAvatar] = await Promise.all([
      pool.query(
        `INSERT INTO replies (post_id, user_id, content)
         VALUES ($1, $2, $3)
         RETURNING id, post_id, content, created_at`,
        [req.params.postId, req.user.id, content]
      ),
      getUserAvatarUrl(req.user.id),
    ]);

    res.status(201).json({
      ...rows[0],
      author: req.user.username,
      author_avatar: authorAvatar,
    });
  } catch (err) {
    if (err.code === "23503") {
      return res.status(404).json({ error: "La carta no existe" });
    }
    next(err);
  }
};
