import { useEffect, useState } from "react";
import { api, formatDate } from "../lib/api.js";
import Modal from "../components/Modal.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";

function PlaylistForm({ onAdded, onCancel }) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return setError("Pegá el link de una playlist pública de Spotify.");
    setSubmitting(true);
    setError("");
    try {
      const created = await api.addPlaylist(url, note);
      onAdded(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <label className="field">
        <span>Link de playlist pública de Spotify</span>
        <input
          type="text"
          placeholder="https://open.spotify.com/playlist/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          autoFocus
        />
      </label>

      <label className="field">
        <span>Nota o descripción (opcional)</span>
        <input
          type="text"
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting || !url.trim()}>
          {submitting ? "Agregando…" : "Agregar playlist"}
        </button>
      </div>
    </form>
  );
}

function TrackForm({ onAdded, onCancel }) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return setError("Pegá el link de una canción de Spotify.");
    setSubmitting(true);
    setError("");
    try {
      const created = await api.addTrack(url, note);
      onAdded(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <label className="field">
        <span>Link de canción de Spotify</span>
        <input
          type="text"
          placeholder="https://open.spotify.com/track/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          autoFocus
        />
      </label>

      <label className="field">
        <span>Nota o recuerdo (opcional)</span>
        <input
          type="text"
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting || !url.trim()}>
          {submitting ? "Agregando…" : "Agregar canción"}
        </button>
      </div>
    </form>
  );
}

export default function Music() {
  const [playlists, setPlaylists] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    api
      .getMusic()
      .then((data) => {
        setPlaylists(data.playlists ?? []);
        setTracks(data.tracks ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      if (target.kind === "playlist") {
        await api.deletePlaylist(target.id);
        setPlaylists((prev) => prev.filter((p) => p.id !== target.id));
      } else {
        await api.deleteTrack(target.id);
        setTracks((prev) => prev.filter((t) => t.id !== target.id));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">
          <BlurText text="Nuestra música" delay={100} trigger="load" />
        </h1>
        <div className="music-head-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setPlaylistOpen(true)}>
            Agregar playlist
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setTrackOpen(true)}>
            Agregar canción
          </button>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="status" role="status">Cargando música…</p>}

      {!loading && (
        <>
          <section className="section" aria-label="Nuestras playlists">
            <h2 className="section-title">
              Nuestras playlists <span className="muted small">{playlists.length}</span>
            </h2>

            {playlists.length === 0 ? (
              <SpotlightCard className="music-empty-card" spotlightColor="#10b981" intensity={0.08}>
                <div className="music-empty-body">
                  <p className="muted">Todavía no agregaron ninguna playlist pública de Spotify.</p>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setPlaylistOpen(true)}
                  >
                    Pegar link de playlist
                  </button>
                </div>
              </SpotlightCard>
            ) : (
              <div className="playlist-grid">
                {playlists.map((item, i) => (
                  <AnimatedContent
                    key={item.id}
                    distance={20}
                    duration={0.55}
                    delay={Math.min(i, 4) * 0.05}
                  >
                    <SpotlightCard className="music-playlist-card" spotlightColor="#10b981" intensity={0.1}>
                      <div className="track-body">
                        <iframe
                          title={`Playlist de Spotify agregada por ${item.added_by}`}
                          className="spotify-embed spotify-embed-playlist"
                          src={`https://open.spotify.com/embed/playlist/${item.spotify_id}?utm_source=generator&theme=0`}
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="lazy"
                        />
                        <div className="track-meta">
                          <div className="track-text">
                            {item.note && <p className="track-note">{item.note}</p>}
                            <p className="muted small">
                              {item.added_by} · {formatDate(item.created_at)}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setDeleting({ ...item, kind: "playlist" })}
                            aria-label="Eliminar playlist"
                            title="Eliminar playlist"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </SpotlightCard>
                  </AnimatedContent>
                ))}
              </div>
            )}
          </section>

          <section className="section" aria-label="Nuestras canciones">
            <h2 className="section-title">
              Nuestras canciones <span className="muted small">{tracks.length}</span>
            </h2>

            {tracks.length === 0 ? (
              <p className="empty">Todavía no hay canciones sueltas. Agregá la primera con su link de Spotify.</p>
            ) : (
              <div className="track-grid">
                {tracks.map((track, i) => (
                  <AnimatedContent
                    key={track.id}
                    distance={20}
                    duration={0.55}
                    delay={Math.min(i, 6) * 0.04}
                  >
                    <SpotlightCard className="track-card" spotlightColor="#fb7185" intensity={0.1}>
                      <div className="track-body">
                        <iframe
                          title={`Canción de Spotify agregada por ${track.added_by}`}
                          className="spotify-embed spotify-embed-track"
                          src={`https://open.spotify.com/embed/track/${track.spotify_id}?utm_source=generator&theme=0`}
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="lazy"
                        />
                        <div className="track-meta">
                          <div className="track-text">
                            {track.note && <p className="track-note">{track.note}</p>}
                            <p className="muted small">
                              {track.added_by} · {formatDate(track.created_at)}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setDeleting({ ...track, kind: "track" })}
                            aria-label="Eliminar canción"
                            title="Eliminar canción"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </SpotlightCard>
                  </AnimatedContent>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <Modal open={playlistOpen} onClose={() => setPlaylistOpen(false)} title="Agregar playlist">
        <PlaylistForm
          onAdded={(created) => {
            setPlaylists((prev) => [created, ...prev]);
            setPlaylistOpen(false);
          }}
          onCancel={() => setPlaylistOpen(false)}
        />
      </Modal>

      <Modal open={trackOpen} onClose={() => setTrackOpen(false)} title="Agregar canción">
        <TrackForm
          onAdded={(created) => {
            setTracks((prev) => [created, ...prev]);
            setTrackOpen(false);
          }}
          onCancel={() => setTrackOpen(false)}
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={deleting?.kind === "playlist" ? "¿Quitar esta playlist?" : "¿Quitar esta canción?"}
      >
        <p className="muted">
          {deleting?.kind === "playlist"
            ? "Se va a quitar de la lista de playlists guardadas."
            : "Se va a quitar de la lista de canciones guardadas."}
        </p>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleting(null)}>
            Cancelar
          </button>
          <button type="button" className="btn btn-danger" onClick={confirmDelete}>
            Eliminar
          </button>
        </div>
      </Modal>
    </>
  );
}
