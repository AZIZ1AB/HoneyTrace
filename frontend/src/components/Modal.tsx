import { useEffect } from "react";
import type { ReactNode } from "react";

interface ModalProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ label, onClose, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <>
      <p className="modal__eyebrow">{eyebrow}</p>
      <h2 className="modal__title">{title}</h2>
      {text && <p className="modal__text">{text}</p>}
    </>
  );
}