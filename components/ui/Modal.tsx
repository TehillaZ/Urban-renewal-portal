"use client";

import { motion } from "framer-motion";
import type { FormEvent, ReactNode } from "react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  title: string;
  titleId: string;
  children: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  size?: "default" | "wide";
};

export function Modal({ title, titleId, children, actions, onClose, onSubmit, size = "default" }: ModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  // Rendered on <body>: an animated (transformed) page wrapper would otherwise make "position: fixed" relative to
  // the whole page instead of the screen, pushing the dialog — and its save button — below the fold.
  return createPortal(
    <motion.div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.form
        className={`modal-panel ${size === "wide" ? "wide" : ""}`}
        onSubmit={onSubmit ?? ((event) => event.preventDefault())}
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        <div className="modal-header">
          <h2 id={titleId} style={{ margin: 0 }}>
            {title}
          </h2>
          <button className="modal-close" type="button" aria-label="סגור" onClick={onClose} autoFocus>
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {actions ? <div className="modal-actions">{actions}</div> : null}
      </motion.form>
    </motion.div>,
    document.body,
  );
}
