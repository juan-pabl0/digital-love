import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { formatDate } from "../lib/api.js";
import "./GradientCarousel.css";

function getOffset(index, activeIndex, total) {
  if (total <= 1) return 0;
  let diff = index - activeIndex;
  if (total === 2) return diff;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

const SPRING = {
  type: "spring",
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export default function GradientCarousel({
  photos,
  onOpen,
  onToggle,
  onDownload,
  onDelete,
  downloadingId,
}) {
  const [rawIndex, setRawIndex] = useState(0);
  const [stageWidth, setStageWidth] = useState(900);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef(null);
  const pointerRef = useRef({ active: false, id: null, startX: 0, moved: false });

  const total = photos.length;
  const activeIndex = total > 0 ? Math.min(rawIndex, total - 1) : 0;
  const activePhoto = photos[activeIndex];

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;
    const update = () => setStageWidth(node.clientWidth || 900);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const goTo = useCallback(
    (next) => {
      if (total <= 1) return;
      setRawIndex(((next % total) + total) % total);
    },
    [total]
  );

  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);

  if (!activePhoto) return null;

  const stepX = Math.min(285, Math.max(135, stageWidth * 0.28));

  const handleKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "Enter" || e.key === " ") {
      if (e.target === e.currentTarget) {
        e.preventDefault();
        onOpen(activePhoto);
      }
    }
  };

  const handlePointerDown = (e) => {
    if (total <= 1) return;
    if (e.target.closest("button")) return;
    pointerRef.current = { active: true, id: e.pointerId, startX: e.clientX, moved: false };
  };

  const handlePointerMove = (e) => {
    const p = pointerRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    const dx = e.clientX - p.startX;
    if (!p.moved && Math.abs(dx) > 8) {
      p.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (p.moved) {
      setDragX(Math.max(-180, Math.min(180, dx)));
    }
  };

  const endPointer = (e) => {
    const p = pointerRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    const dx = e.clientX - p.startX;
    const wasMoved = p.moved;
    p.active = false;
    if (wasMoved) {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setDragging(false);
      setDragX(0);
      if (Math.abs(dx) > 45) {
        if (dx < 0) goNext();
        else goPrev();
      }
      // Evita que un click sintético tras arrastrar abra la foto
      setTimeout(() => {
        p.moved = false;
      }, 0);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="gc-shell"
        role="region"
        aria-roledescription="carousel"
        aria-label="Fotos favoritas"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        <div className="gc-ambient" aria-hidden="true">
          <AnimatePresence mode="sync">
            <motion.div
              key={activePhoto.id}
              className="gc-ambient-layer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <img className="gc-ambient-img" src={activePhoto.url} alt="" />
            </motion.div>
          </AnimatePresence>
        </div>

        <div
          ref={stageRef}
          className={`gc-stage${dragging ? " is-dragging" : ""}${total <= 1 ? " is-single" : ""}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        >
          {photos.map((photo, index) => {
            const offset = getOffset(index, activeIndex, total);
            const abs = Math.abs(offset);
            const isVisible = abs <= 2;
            const isActive = offset === 0;

            const baseX =
              abs <= 1 ? offset * stepX : Math.sign(offset) * stepX * 1.68;
            const x = baseX + (dragging ? dragX * 0.35 : 0);
            const z = -abs * 130;
            const rotateY = isActive ? 0 : Math.sign(offset) * (abs === 1 ? -22 : -34);
            const scale = isActive ? 1 : abs === 1 ? 0.84 : 0.68;
            const opacity = !isVisible ? 0 : isActive ? 1 : abs === 1 ? 0.78 : 0.38;

            return (
              <motion.article
                key={photo.id}
                className={`gc-card${isActive ? " is-active" : ""}`}
                initial={false}
                animate={{
                  x,
                  z,
                  rotateY,
                  scale,
                  opacity,
                }}
                transition={dragging ? { duration: 0 } : SPRING}
                style={{
                  zIndex: 10 - abs * 3,
                  pointerEvents: isVisible ? "auto" : "none",
                }}
                aria-hidden={!isVisible}
                onClick={() => {
                  if (pointerRef.current.moved) return;
                  if (isActive) {
                    onOpen(photo);
                  } else {
                    goTo(index);
                  }
                }}
              >
                <img
                  className="gc-card-img"
                  src={photo.url}
                  alt={photo.description || `Foto subida por ${photo.uploaded_by}`}
                  draggable={false}
                />

                <div className="gc-card-shade" aria-hidden="true" />

                <div className="gc-card-meta">
                  <div className="gc-card-text">
                    {photo.description && <p className="gc-card-desc">{photo.description}</p>}
                    <p className="gc-card-sub">
                      {photo.uploaded_by} · {formatDate(photo.created_at)}
                    </p>
                  </div>

                  {isActive && (
                    <div className="photo-actions">
                      <button
                        type="button"
                        className={`icon-btn gc-icon-btn${photo.is_favorite ? " is-on" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggle(photo);
                        }}
                        aria-pressed={photo.is_favorite}
                        aria-label="Quitar de favoritas"
                        title="Quitar de favoritas"
                      >
                        ♥
                      </button>
                      <button
                        type="button"
                        className="icon-btn gc-icon-btn"
                        disabled={downloadingId === photo.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownload(photo);
                        }}
                        aria-label="Descargar foto"
                        title="Descargar foto"
                      >
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="icon-btn gc-icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(photo);
                        }}
                        aria-label="Eliminar foto"
                        title="Eliminar foto"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}

          {total > 1 && (
            <>
              <button
                type="button"
                className="gc-nav gc-nav-prev"
                onClick={goPrev}
                aria-label="Foto anterior"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                className="gc-nav gc-nav-next"
                onClick={goNext}
                aria-label="Foto siguiente"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </>
          )}
        </div>

        {total > 1 && (
          <div className="gc-footer">
            {total <= 12 ? (
              <div className="gc-dots" role="tablist" aria-label="Elegir foto favorita">
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    role="tab"
                    aria-selected={index === activeIndex}
                    aria-label={`Ver foto ${index + 1} de ${total}`}
                    className={`gc-dot${index === activeIndex ? " is-active" : ""}`}
                    onClick={() => goTo(index)}
                  />
                ))}
              </div>
            ) : (
              <span className="muted small">
                {activeIndex + 1} / {total}
              </span>
            )}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
