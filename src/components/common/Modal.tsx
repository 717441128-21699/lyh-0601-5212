import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onCancel: () => void;
  onOk?: () => void;
  title?: string | ReactNode;
  okText?: string;
  cancelText?: string;
  children: ReactNode;
  width?: number;
  maskClosable?: boolean;
  footer?: ReactNode | null;
  confirmLoading?: boolean;
}

export default function Modal({
  open,
  onCancel,
  onOk,
  title,
  okText = "确认",
  cancelText = "取消",
  children,
  width = 520,
  maskClosable = true,
  footer,
  confirmLoading = false,
}: ModalProps) {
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
      if (e.key === "Escape" && open) onCancel();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, onCancel]);

  if (!open) return null;

  const handleMaskClick = () => {
    if (maskClosable) onCancel();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm"
        onClick={handleMaskClick}
      />

      <div
        className={cn(
          "relative bg-dark-800 rounded-xl border border-dark-600 shadow-2xl",
          "flex flex-col animate-fade-in-up w-full"
        )}
        style={{ maxWidth: width }}
      >
        {(title || true) && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
            <div className="text-base font-semibold text-white">{title}</div>
            <button
              onClick={onCancel}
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

        <div className="flex-1 px-6 py-5 overflow-y-auto">{children}</div>

        {footer !== null && (
          <div className="flex-shrink-0 px-6 py-4 border-t border-dark-600 bg-dark-800/90 flex justify-end gap-3">
            {footer ?? (
              <>
                <button
                  onClick={onCancel}
                  className={cn(
                    "px-4 py-2 rounded-md text-sm font-medium",
                    "bg-dark-700 text-dark-100 hover:bg-dark-600",
                    "border border-dark-600 transition-colors duration-150"
                  )}
                >
                  {cancelText}
                </button>
                <button
                  onClick={onOk}
                  disabled={confirmLoading}
                  className={cn(
                    "px-4 py-2 rounded-md text-sm font-medium",
                    "bg-primary-500 text-white hover:bg-primary-600",
                    "transition-colors duration-150",
                    "disabled:opacity-60 disabled:cursor-not-allowed"
                  )}
                >
                  {confirmLoading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      处理中
                    </span>
                  ) : (
                    okText
                  )}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
