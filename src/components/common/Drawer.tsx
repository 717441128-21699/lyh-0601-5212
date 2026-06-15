import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string | ReactNode;
  width?: number;
  children: ReactNode;
  footer?: ReactNode;
}

export default function Drawer({
  open,
  onClose,
  title,
  width = 600,
  children,
  footer,
}: DrawerProps) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-dark-950/70 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      <div
        className={cn(
          "absolute top-0 right-0 h-full bg-dark-800 border-l border-dark-600",
          "shadow-2xl flex flex-col animate-slide-in-right"
        )}
        style={{ width }}
      >
        {(title || true) && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600 flex-shrink-0">
            <div className="text-lg font-semibold text-white truncate">
              {title}
            </div>
            <button
              onClick={onClose}
              className={cn(
                "w-8 h-8 rounded-md flex items-center justify-center",
                "text-dark-200 hover:text-white hover:bg-dark-700",
                "transition-colors duration-150"
              )}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex-shrink-0 px-6 py-4 border-t border-dark-600 bg-dark-800/90 backdrop-blur-sm">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
