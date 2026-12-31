import {
  CheckCircle2,
  CircleAlert,
  Info,
  X,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ToastVariant = "success" | "error" | "info";

type ToastItem = {
  id: number;
  variant: ToastVariant;
  title: string;
  message?: string;
};

type ToastProps = {
  variant?: ToastVariant;
  title: string;
  message?: string;
  onClose?: () => void;
};

const icons: Record<ToastVariant, ReactNode> = {
  success: <CheckCircle2 size={17} />,
  error: <CircleAlert size={17} />,
  info: <Info size={17} />,
};

export function Toast({
  variant = "info",
  title,
  message,
  onClose,
}: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in flex w-full max-w-sm items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 shadow-[var(--shadow-md)]"
    >
      <div
        className={[
          "mt-0.5 shrink-0",
          variant === "success" ? "text-[var(--success)]" : "",
          variant === "error" ? "text-[var(--danger)]" : "",
          variant === "info" ? "text-[var(--accent)]" : "",
        ].join(" ")}
      >
        {icons[variant]}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--text-primary)]">{title}</p>

        {message && (
          <p className="mt-0.5 text-xs leading-5 text-[var(--text-secondary)]">
            {message}
          </p>
        )}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="shrink-0 rounded-[var(--radius-sm)] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

type ShowToastOptions = {
  variant?: ToastVariant;
  title: string;
  message?: string;
  duration?: number;
};

type ToastContextValue = {
  showToast: (options: ShowToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      variant = "info",
      title,
      message,
      duration = 3200,
    }: ShowToastOptions) => {
      const id = nextIdRef.current++;

      setToasts((current) => [...current.slice(-2), { id, variant, title, message }]);

      window.setTimeout(() => {
        dismiss(id);
      }, duration);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-label="Notifications"
          className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-5 sm:left-auto sm:right-5"
        >
          {toasts.map((toast) => (
            <div key={toast.id} className="pointer-events-auto w-full sm:w-auto">
              <Toast
                variant={toast.variant}
                title={toast.title}
                message={toast.message}
                onClose={() => dismiss(toast.id)}
              />
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return context;
}
