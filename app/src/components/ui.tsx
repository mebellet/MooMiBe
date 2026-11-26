import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./Icon";

// ---------- Bottom-Sheet ----------
type SheetRender = (close: () => void) => ReactNode;
interface UiApi {
  openSheet: (render: SheetRender) => void;
  closeSheet: () => void;
  toast: (msg: string) => void;
}
const UiCtx = createContext<UiApi | null>(null);
export const useUi = () => {
  const c = useContext(UiCtx);
  if (!c) throw new Error("useUi außerhalb von UiProvider");
  return c;
};

export function UiProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetRender | null>(null);
  const [open, setOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const closeSheet = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => setSheet(null), 280);
  }, []);
  const openSheet = useCallback((render: SheetRender) => {
    setSheet(() => render);
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
  }, []);
  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSheet();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeSheet]);

  return (
    <UiCtx.Provider value={{ openSheet, closeSheet, toast }}>
      {children}
      <div className={"overlay" + (open ? " open" : "")} onClick={closeSheet} />
      <section className={"sheet" + (open ? " open" : "")} role="dialog" aria-modal="true">
        {sheet && (
          <>
            <div className="grab" />
            {sheet(closeSheet)}
          </>
        )}
      </section>
      <div className={"toast" + (toastMsg ? " show" : "")} role="status">
        <Icon name="check" />
        {toastMsg}
      </div>
    </UiCtx.Provider>
  );
}

export function SheetHead({ title, sub, onClose }: { title: string; sub?: string; onClose: () => void }) {
  return (
    <div className="sh-head">
      <div>
        <h3>{title}</h3>
        {sub && <p>{sub}</p>}
      </div>
      <button className="x" onClick={onClose} aria-label="Schließen">
        <Icon name="x" />
      </button>
    </div>
  );
}

// ---------- Regler ----------
export function RangeSlider(props: {
  id: string;
  label: ReactNode;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  color: string;
  lo: string;
  hi: string;
  display?: string;
}) {
  const { id, label, value, onChange, min = 0, max = 10, step = 1, color, lo, hi, display } = props;
  const p = ((value - min) / (max - min)) * 100;
  return (
    <div className="sl">
      <div className="sl-head">
        <label className="sl-name" htmlFor={id}>{label}</label>
        <span className="sl-val">{display ?? value}</span>
      </div>
      <input
        type="range" id={id} min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ["--fill" as string]: color, ["--p" as string]: `${p}%` }}
        aria-valuetext={display ?? `${value} von ${max}`}
      />
      <div className="sl-ends"><span>{lo}</span><span>{hi}</span></div>
    </div>
  );
}

/** Zweistufiger Lösch-Knopf: erst antippen, dann bestätigen */
export function ConfirmButton({ onConfirm, children, confirmText = "Wirklich löschen?", className = "btn btn-d", style }: {
  onConfirm: () => void; children: ReactNode; confirmText?: string; className?: string; style?: CSSProperties;
}) {
  const [armed, setArmed] = useState(false);
  return (
    <button className={className} style={style} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirmText : children}
    </button>
  );
}
