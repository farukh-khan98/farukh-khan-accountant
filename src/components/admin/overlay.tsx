"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Btn, CheckIcon, Spinner, cx } from "./ui";

export { Spinner };

/* ------------------------------------------------------------------------------------------------
 * Shared overlays for the admin: a Modal (locks the page behind it, closes on outside click and
 * Escape), a themed confirm dialog (replaces window.confirm) and a stack of toasts.
 * ---------------------------------------------------------------------------------------------- */

/** Stops the page behind from scrolling while any overlay is open (counted, so nested overlays are safe). */
let scrollLocks = 0;
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const body = document.body;
    const html = document.documentElement;
    if (scrollLocks++ === 0) {
      const bar = window.innerWidth - html.clientWidth;
      body.dataset.lockOverflow = body.style.overflow;
      body.dataset.lockPad = body.style.paddingRight;
      html.dataset.lockOverflow = html.style.overflow;
      body.style.overflow = "hidden";
      html.style.overflow = "hidden";
      if (bar > 0) body.style.paddingRight = `${bar}px`; // keep the layout from jumping when the scrollbar goes
    }
    return () => {
      if (--scrollLocks === 0) {
        body.style.overflow = body.dataset.lockOverflow ?? "";
        body.style.paddingRight = body.dataset.lockPad ?? "";
        html.style.overflow = html.dataset.lockOverflow ?? "";
      }
    };
  }, [active]);
}

/** Only the top-most open overlay reacts to Escape. */
const overlayStack: symbol[] = [];

export function Modal({
  onClose,
  label,
  layer = "z-50",
  dismissible = true,
  panelClassName,
  children,
}: {
  onClose: () => void;
  label: string;
  layer?: "z-50" | "z-[70]" | "z-[80]";
  dismissible?: boolean;
  panelClassName?: string;
  children: ReactNode;
}) {
  useScrollLock(true);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const dismissRef = useRef(dismissible);
  useEffect(() => {
    dismissRef.current = dismissible;
  }, [dismissible]);

  useEffect(() => {
    const id = Symbol("overlay");
    overlayStack.push(id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && overlayStack[overlayStack.length - 1] === id && dismissRef.current) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      overlayStack.splice(overlayStack.indexOf(id), 1);
    };
  }, []);

  // A click only closes the modal if it started AND ended on the dark backdrop (so dragging a text selection out of a field does not).
  const downOnBackdrop = useRef(false);
  return (
    <div
      className={cx("fk-admin-fade fixed inset-0 flex items-end justify-center overscroll-contain bg-ink-black/50 backdrop-blur-sm sm:items-center sm:p-6", layer)}
      onMouseDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget;
      }}
      onMouseUp={(e) => {
        if (downOnBackdrop.current && e.target === e.currentTarget && dismissible) onClose();
        downOnBackdrop.current = false;
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx(
          "fk-admin-pop fk-no-scrollbar max-h-[94dvh] w-full overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white shadow-[0_30px_80px_rgb(0_0_0/0.3)] sm:rounded-[2rem]",
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/* --------------------------------------------- confirm -------------------------------------------- */

export interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  /** An optional tick box under the text (e.g. "Also delete it from YouTube"). */
  checkbox?: { label: string; hint?: string };
}
export interface ConfirmResult {
  ok: boolean;
  checked: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<ConfirmResult>;
const ConfirmContext = createContext<ConfirmFn>(async () => ({ ok: false, checked: false }));
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<{ options: ConfirmOptions; resolve: (r: ConfirmResult) => void } | null>(null);
  const confirm = useCallback<ConfirmFn>((options) => new Promise((resolve) => setPending({ options, resolve })), []);
  const finish = (result: ConfirmResult) => {
    pending?.resolve(result);
    setPending(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && <ConfirmDialog key={pending.options.title} options={pending.options} onDone={finish} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({ options, onDone }: { options: ConfirmOptions; onDone: (r: ConfirmResult) => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Modal onClose={() => onDone({ ok: false, checked: false })} label={options.title} layer="z-[70]" panelClassName="max-w-md p-6 sm:p-7">
      <h2 className="font-heading text-2xl leading-tight font-semibold text-ink-black">{options.title}</h2>
      {options.body && <div className="mt-2 text-[15px] leading-relaxed text-muted">{options.body}</div>}
      {options.checkbox && (
        <button
          type="button"
          role="checkbox"
          aria-checked={checked}
          onClick={() => setChecked((c) => !c)}
          className={cx(
            "mt-4 flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left transition",
            checked ? "border-red-500 bg-red-50" : "border-black/10 hover:border-black/25",
          )}
        >
          <span className={cx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 text-white", checked ? "border-red-600 bg-red-600" : "border-black/25")} aria-hidden>
            {checked && <CheckIcon className="size-3" />}
          </span>
          <span className="min-w-0">
            <span className="block font-medium text-ink-black">{options.checkbox.label}</span>
            {options.checkbox.hint && <span className="block text-sm text-muted">{options.checkbox.hint}</span>}
          </span>
        </button>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Btn variant="ghost" onClick={() => onDone({ ok: false, checked: false })}>
          {options.cancelLabel ?? "Cancel"}
        </Btn>
        <Btn variant={options.danger ? "dangerSolid" : "primary"} onClick={() => onDone({ ok: true, checked })} autoFocus>
          {options.confirmLabel ?? "Confirm"}
        </Btn>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------- toasts --------------------------------------------- */

export type ToastTone = "ok" | "error" | "info";
interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}
type ToastFn = (text: string, tone?: ToastTone) => void;
const ToastContext = createContext<ToastFn>(() => undefined);
export const useToast = () => useContext(ToastContext);

const TONE: Record<ToastTone, { icon: string; dot: string; ms: number }> = {
  ok: { icon: "✓", dot: "bg-emerald-500", ms: 5000 },
  info: { icon: "i", dot: "bg-brand", ms: 6000 },
  error: { icon: "!", dot: "bg-red-600", ms: 12000 },
};

let toastId = 0;

export function ToastProvider({ initial, children }: { initial?: { text: string; tone: ToastTone } | null; children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>(() => (initial ? [{ id: ++toastId, ...initial }] : []));
  const dismiss = useCallback((id: number) => setToasts((cur) => cur.filter((t) => t.id !== id)), []);
  const toast = useCallback<ToastFn>((text, tone = "ok") => {
    setToasts((cur) => (cur.some((t) => t.text === text) ? cur : [...cur.slice(-3), { id: ++toastId, text, tone }]));
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed top-4 left-1/2 z-[90] flex w-[min(calc(100vw-2rem),25rem)] -translate-x-1/2 flex-col gap-2 sm:right-5 sm:left-auto sm:translate-x-0">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const tone = TONE[toast.tone];
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), tone.ms);
    return () => clearTimeout(t);
  }, [toast.id, tone.ms, onDismiss]);

  return (
    <div role={toast.tone === "error" ? "alert" : "status"} className="fk-admin-toast pointer-events-auto flex items-start gap-3 rounded-2xl bg-white py-3 pr-3 pl-3.5 text-[15px] leading-snug text-ink shadow-[0_14px_40px_rgb(0_0_0/0.18)] ring-1 ring-black/5">
      <span className={cx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white", tone.dot)} aria-hidden>
        {toast.tone === "ok" ? <CheckIcon className="size-3.5" /> : tone.icon}
      </span>
      <span className="min-w-0 flex-1 py-0.5 break-words">{toast.text}</span>
      <button type="button" onClick={() => onDismiss(toast.id)} aria-label="Dismiss" className="grid size-7 shrink-0 place-items-center rounded-full text-lg leading-none text-muted hover:bg-black/5">
        ×
      </button>
    </div>
  );
}
