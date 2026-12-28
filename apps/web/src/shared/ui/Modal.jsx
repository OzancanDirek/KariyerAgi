import { useEffect } from "react";
import i18n from "../../i18n.js";
import { X } from "lucide-react";
const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "md"
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);
  if (!isOpen) {
    return null;
  }
  const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-2xl",
"2xl": "max-w-4xl"
  };
  return <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
  >
      <div
    className="fixed inset-0"
    onClick={onClose}
    aria-hidden="true"
  />

      <div
    className={`relative w-full ${maxWidthClasses[maxWidth]} bg-surface rounded-md border border-line-strong overflow-hidden z-10 transition-all`}
  >
        <div className="flex items-start justify-between p-6 border-b border-line">
          <div>
            <h3 id="modal-title" className="font-display text-xl font-semibold text-ink">
              {title}
            </h3>
            {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
          </div>
          <button
    onClick={onClose}
    className="text-muted hover:text-ink p-1 rounded-md hover:bg-wash transition-colors"
    aria-label={i18n.t('Kapat')}
  >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>;
};
export {
  Modal
};
