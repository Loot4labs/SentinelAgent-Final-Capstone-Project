import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type ToastTone = "good" | "bad" | "info";
interface Item { id: number; message: string; tone: ToastTone }

const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => {});

/** Small notifications for confirmations, warnings and errors that don't take over the screen. */
export const useToast = () => useContext(ToastContext);

const STYLE: Record<ToastTone, string> = {
  good: "bg-green-700 text-white",
  bad: "bg-red-700 text-white",
  info: "bg-slate-900 text-white",
};
const ICON = { good: CircleCheck, bad: CircleAlert, info: Info };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const toast = useCallback((message: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.random();
    setItems((t) => [...t, { id, message, tone }]);
    setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2 px-4">
        {items.map(({ id, message, tone }) => {
          const Icon = ICON[tone];
          return (
            <div key={id} role="status" className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-xl px-4 py-3 shadow-lg motion-safe:animate-[toast_0.2s_ease-out] ${STYLE[tone]}`}>
              <Icon className="size-5 shrink-0" aria-hidden />
              <span>{message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
