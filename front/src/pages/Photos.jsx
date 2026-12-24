import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, formatDate } from "../lib/api.js";
import GradientCarousel from "../components/GradientCarousel.jsx";
import Modal from "../components/Modal.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";

const MAX_BYTES = 10 * 1024 * 1024;

function UploadForm({ onUploaded, onCancel }) {
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    setError("");
    if (!picked) return setFile(null);
    if (picked.size > MAX_BYTES) {
      setFile(null);
      return setError("La foto supera el límite de 10 MB.");
    }
    setFile(picked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError("Elegí una foto JPG o JPEG.");
    setSubmitting(true);
    setError("");
    try {
      const created = await api.uploadPhoto({
        file,
        description,
        is_favorite: favorite,
      });
      onUploaded(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <label className="field">
        <span>Foto (JPG o JPEG, hasta 10 MB)</span>
        <input type="file" accept=".jpg,.jpeg,image/jpeg" onChange={handleFile} required />
      </label>

      {preview && <img className="upload-preview" src={preview} alt="Vista previa de la foto elegida" />}

      <label className="field">
        <span>Descripción (opcional)</span>
        <input
          type="text"
          value={description}
          maxLength={200}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <label className="check">
        <input type="checkbox" checked={favorite} onChange={(e) => setFavorite(e.target.checked)} />
        <span>Marcar como favorita</span>
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Subiendo…" : "Subir foto"}
        </button>
      </div>
    </form>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function PhotoCard({ photo, onOpen, onToggle, onDownload, onDelete, downloadingId }) {
  return (
    <figure className="photo">
      <button
        type="button"
        className="photo-open"
        onClick={() => onOpen(photo)}
        aria-label={`Ver foto${photo.description ? `: ${photo.description}` : ""}`}
      >
        <img src={photo.url} alt={photo.description || `Foto subida por ${photo.uploaded_by}`} loading="lazy" />
      </button>

      <figcaption className="photo-meta">
        <div className="photo-text">
          {photo.description && <p className="photo-desc">{photo.description}</p>}
          <p className="muted small">
            {photo.uploaded_by} · {formatDate(photo.created_at)}
          </p>
        </div>

        <div className="photo-actions">
          <button
            type="button"
            className={`icon-btn${photo.is_favorite ? " is-on" : ""}`}
            onClick={() => onToggle(photo)}
            aria-pressed={photo.is_favorite}
            aria-label={photo.is_favorite ? "Quitar de favoritas" : "Marcar como favorita"}
            title={photo.is_favorite ? "Quitar de favoritas" : "Marcar como favorita"}
          >
            {photo.is_favorite ? "♥" : "♡"}
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={downloadingId === photo.id}
            onClick={() => onDownload(photo)}
            aria-label="Descargar foto"
            title="Descargar foto"
          >
            <DownloadIcon />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onDelete(photo)}
            aria-label="Eliminar foto"
            title="Eliminar foto"
          >
            ✕
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

function Gallery({ title, photos, ...handlers }) {
  if (photos.length === 0) return null;
  return (
    <section className="section" aria-label={title}>
      <h2 className="section-title">
        {title} <span className="muted small">{photos.length}</span>
      </h2>
      <div className="photo-grid">
        {photos.map((photo, i) => (
          <AnimatedContent key={photo.id} distance={24} duration={0.6} delay={Math.min(i, 8) * 0.04}>
            <PhotoCard photo={photo} {...handlers} />
          </AnimatedContent>
        ))}
      </div>
    </section>
  );
}

export default function Photos() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const swipeStartX = useRef(null);

  useEffect(() => {
    api
      .getPhotos()
      .then(({ favorites, others }) => setPhotos([...favorites, ...others]))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const sorted = useMemo(
    () => [...photos].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [photos]
  );
  const favorites = useMemo(() => sorted.filter((p) => p.is_favorite), [sorted]);
  const others = useMemo(() => sorted.filter((p) => !p.is_favorite), [sorted]);

  const viewingList = useMemo(
    () => (viewing ? (viewing.list === "favorites" ? favorites : others) : []),
    [viewing, favorites, others]
  );
  const viewingIndex = viewing ? viewingList.findIndex((p) => p.id === viewing.id) : -1;
  const viewingPhoto = viewingIndex >= 0 ? viewingList[viewingIndex] : null;

  const stepViewing = useCallback(
    (delta) => {
      if (!viewing || viewingList.length <= 1 || viewingIndex < 0) return;
      const nextIndex = (viewingIndex + delta + viewingList.length) % viewingList.length;
      setViewing({ list: viewing.list, id: viewingList[nextIndex].id });
    },
    [viewing, viewingList, viewingIndex]
  );

  useEffect(() => {
    if (!viewingPhoto || viewingList.length <= 1) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepViewing(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepViewing(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewingPhoto, viewingList.length, stepViewing]);

  const handleUploaded = (created) => {
    setPhotos((prev) => [created, ...prev]);
    setUploadOpen(false);
  };

  const handleToggle = async (photo) => {
    try {
      const { is_favorite } = await api.toggleFavorite(photo.id);
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, is_favorite } : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownload = async (photo) => {
    setError("");
    setDownloadingId(photo.id);
    try {
      await api.downloadPhoto(photo);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    try {
      await api.deletePhoto(target.id);
      setPhotos((prev) => prev.filter((p) => p.id !== target.id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">
          <BlurText text="Nuestras fotos" delay={100} trigger="load" />
        </h1>
        <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
          Subir foto
        </button>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="status" role="status">Cargando fotos…</p>}
      {!loading && photos.length === 0 && !error && (
        <p className="empty">Todavía no hay fotos. Subí la primera.</p>
      )}

      {favorites.length > 0 && (
        <section className="section" aria-label="Favoritas">
          <h2 className="section-title">
            Favoritas <span className="muted small">{favorites.length}</span>
          </h2>
          <GradientCarousel
            photos={favorites}
            onOpen={(photo) => setViewing({ list: "favorites", id: photo.id })}
            onToggle={handleToggle}
            onDownload={handleDownload}
            onDelete={setDeleting}
            downloadingId={downloadingId}
          />
        </section>
      )}
      <Gallery
        title="Todas"
        photos={others}
        onOpen={(photo) => setViewing({ list: "others", id: photo.id })}
        onToggle={handleToggle}
        onDownload={handleDownload}
        onDelete={setDeleting}
        downloadingId={downloadingId}
      />

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Subir una foto">
        <UploadForm onUploaded={handleUploaded} onCancel={() => setUploadOpen(false)} />
      </Modal>

      <Modal
        open={Boolean(viewingPhoto)}
        onClose={() => setViewing(null)}
        title={viewingPhoto?.description || "Foto"}
        wide
      >
        {viewingPhoto && (
          <>
            <div
              className="lightbox-stage"
              onTouchStart={(e) => {
                swipeStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (swipeStartX.current === null || viewingList.length <= 1) return;
                const endX = e.changedTouches[0]?.clientX ?? swipeStartX.current;
                const dx = endX - swipeStartX.current;
                swipeStartX.current = null;
                if (Math.abs(dx) > 40) {
                  stepViewing(dx < 0 ? 1 : -1);
                }
              }}
            >
              <img
                className="lightbox-img"
                src={viewingPhoto.url}
                alt={viewingPhoto.description || "Foto ampliada"}
              />
              {viewingList.length > 1 && (
                <>
                  <button
                    type="button"
                    className="lightbox-nav lightbox-nav-prev"
                    onClick={() => stepViewing(-1)}
                    aria-label="Foto anterior"
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="lightbox-nav lightbox-nav-next"
                    onClick={() => stepViewing(1)}
                    aria-label="Foto siguiente"
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </>
              )}
            </div>

            <div className="lightbox-foot">
              <p className="muted small">
                {viewingPhoto.uploaded_by} · {formatDate(viewingPhoto.created_at)}
                {viewingList.length > 1 && ` · ${viewingIndex + 1} / ${viewingList.length}`}
              </p>
              <button
                type="button"
                className="btn btn-ghost lightbox-download"
                disabled={downloadingId === viewingPhoto.id}
                onClick={() => handleDownload(viewingPhoto)}
              >
                <DownloadIcon />
                <span>{downloadingId === viewingPhoto.id ? "Descargando…" : "Descargar"}</span>
              </button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title="¿Eliminar esta foto?">
        <p className="muted">Se borra para siempre, también de Cloudinary.</p>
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
