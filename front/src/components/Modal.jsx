import { useEffect, useRef } from "react";

/** Modal accesible basado en <dialog>: Esc y clic fuera lo cierran. */
export default function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`modal${wide ? " modal-wide" : ""}`}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      {open && (
        <div className="modal-body">
          {title && <h2 className="modal-title">{title}</h2>}
          {children}
        </div>
      )}
    </dialog>
  );
}
