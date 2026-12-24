import { pool } from "../config/db.js";

const TRACK_RE =
  /^(?:spotify:track:([A-Za-z0-9]{10,40})|https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?track\/([A-Za-z0-9]{10,40})(?:[/?#].*)?)$/i;

const PLAYLIST_RE =
  /^(?:spotify:playlist:([A-Za-z0-9]{10,40})|https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?playlist\/([A-Za-z0-9]{10,40})(?:[/?#].*)?)$/i;

const extractSpotifyId = (rawUrl, regex) => {
  const cleaned = typeof rawUrl === "string" ? rawUrl.trim() : "";
  const match = cleaned.match(regex);
  return match ? match[1] || match[2] : null;
};

export const getMusic = async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        m.id,
        m.kind,
        m.spotify_id,
        m.note,
        m.created_at,
        u.username AS added_by
      FROM music_items m
      JOIN users u ON u.id = m.user_id
      ORDER BY m.created_at DESC
    `);

    const playlists = rows.filter((r) => r.kind === "playlist");
    const tracks = rows.filter((r) => r.kind === "track");

    res.json({ playlists, tracks });
  } catch (err) {
    next(err);
  }
};

export const addPlaylist = async (req, res, next) => {
  try {
    const spotifyId = extractSpotifyId(req.body.url, PLAYLIST_RE);
    if (!spotifyId) {
      return res.status(400).json({
        error: "Pegá un link válido de una playlist pública de Spotify",
      });
    }

    const note = req.body.note?.trim().slice(0, 200) || null;

    const existing = await pool.query(
      "SELECT id FROM music_items WHERE kind = 'playlist' AND spotify_id = $1 LIMIT 1",
      [spotifyId]
    );
    if (existing.rows[0]) {
      return res.status(409).json({ error: "Esa playlist ya está agregada" });
    }

    const { rows } = await pool.query(
      `INSERT INTO music_items (user_id, kind, spotify_id, note)
       VALUES ($1, 'playlist', $2, $3)
       RETURNING id, kind, spotify_id, note, created_at`,
      [req.user.id, spotifyId, note]
    );

    res.status(201).json({
      ...rows[0],
      added_by: req.user.username,
    });
  } catch (err) {
    next(err);
  }
};

export const deletePlaylist = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "DELETE FROM music_items WHERE id = $1 AND kind = 'playlist' RETURNING id",
      [req.params.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Playlist no encontrada" });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

export const addTrack = async (req, res, next) => {
  try {
    const spotifyId = extractSpotifyId(req.body.url, TRACK_RE);
    if (!spotifyId) {
      return res.status(400).json({
        error: "Pegá un link válido de una canción de Spotify (open.spotify.com/track/...)",
      });
    }

    const note = req.body.note?.trim().slice(0, 200) || null;

    const existing = await pool.query(
      "SELECT id FROM music_items WHERE kind = 'track' AND spotify_id = $1 LIMIT 1",
      [spotifyId]
    );
    if (existing.rows[0]) {
      return res.status(409).json({ error: "Esa canción ya está agregada" });
    }

    const { rows } = await pool.query(
      `INSERT INTO music_items (user_id, kind, spotify_id, note)
       VALUES ($1, 'track', $2, $3)
       RETURNING id, kind, spotify_id, note, created_at`,
      [req.user.id, spotifyId, note]
    );

    res.status(201).json({
      ...rows[0],
      added_by: req.user.username,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteTrack = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "DELETE FROM music_items WHERE id = $1 AND kind = 'track' RETURNING id",
      [req.params.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Canción no encontrada" });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};
