import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const Modal = ({ isOpen, onClose, title, children, width, centered = false }) => {
  const [show, setShow] = useState(isOpen);

  useEffect(() => {
    if (isOpen) setShow(true);
    else {
      const timer = setTimeout(() => setShow(false), 260);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!show) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-end ${
        centered ? "sm:items-center" : "sm:items-start"
      } justify-center p-0 sm:p-4 overflow-y-auto transition-opacity duration-250 ${
        isOpen ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-all"
        onClick={onClose}
      />

      {/* Native Mobile Bottom Sheet / Desktop Modal */}
      <div
        className={`bg-surface text-fg-main rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:w-auto ${
          width || "sm:max-w-lg"
        } relative z-10 overflow-hidden transform transition-all duration-250 ${
          centered ? "" : "sm:mt-10"
        } ${
          isOpen
            ? "translate-y-0 sm:scale-100"
            : "translate-y-full sm:translate-y-6 sm:scale-95"
        }`}
        style={{ maxHeight: "90vh" }}
      >
        {/* Mobile Drag Pill */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        {/* Body */}
        <div
          className="p-5 sm:p-6 overflow-y-auto"
          style={{
            maxHeight: "calc(90vh - 24px)",
            paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
          }}
        >
          {title ? (
            <h3 className="font-bold text-fg-main text-base sm:text-lg mb-3">{title}</h3>
          ) : null}
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
