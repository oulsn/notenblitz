import { useEffect, useRef } from "react";

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 30;
export const DEFAULTS = { timed: true, seconds: 8, theme: "dark", shake: true };

const THEMES = [
  { key: "dark", label: "Dunkel" },
  { key: "light", label: "Hell" },
  { key: "sepia", label: "Sepia" },
];

// Gespeichertes nur übernehmen, wenn es gültig ist
export function cleanSettings(raw) {
  const s = { ...DEFAULTS };
  if (typeof raw?.timed === "boolean") s.timed = raw.timed;
  if (typeof raw?.shake === "boolean") s.shake = raw.shake;
  if (THEMES.some((t) => t.key === raw?.theme)) s.theme = raw.theme;
  if (Number.isFinite(raw?.seconds)) {
    s.seconds = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round(raw.seconds)));
  }
  return s;
}

function Switch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between text-left">
      {label}
      <span className={`flex h-7 w-12 rounded-full p-1 transition-colors ${checked ? "justify-end bg-accent" : "bg-track"}`}>
        <span className="h-5 w-5 rounded-full bg-paper shadow" />
      </span>
    </button>
  );
}

export default function Settings({ open, settings, onChange, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
  }, [open]);
  const close = () => ref.current.close();

  return (
    <dialog ref={ref} onClose={onClose} aria-label="Einstellungen"
      onClick={(e) => e.target === ref.current && close()}
      className="m-auto w-[min(92vw,24rem)] rounded-3xl bg-panel text-text shadow-xl backdrop:bg-black/50">
      <div className="space-y-2 p-5">
        <h2 className="text-lg font-bold">Einstellungen</h2>
        <Switch label="Zeit und Punkte" checked={settings.timed} onChange={(timed) => onChange({ timed })} />
        <label className={`block ${settings.timed ? "" : "opacity-40"}`}>
          <span className="flex justify-between">
            Zeit pro Note <b className="tabular-nums">{settings.seconds} s</b>
          </span>
          <input type="range" min={MIN_SECONDS} max={MAX_SECONDS} value={settings.seconds}
            disabled={!settings.timed} onChange={(e) => onChange({ seconds: Number(e.target.value) })}
            className="h-11 w-full accent-accent" />
        </label>
        <Switch label="Rütteln" checked={settings.shake} onChange={(shake) => onChange({ shake })} />
        <div role="group" aria-label="Farbschema" className="grid grid-cols-3 gap-2 pt-1">
          {THEMES.map((t) => (
            <button key={t.key} type="button" aria-pressed={settings.theme === t.key}
              onClick={() => onChange({ theme: t.key })}
              className={`min-h-11 rounded-xl text-sm font-semibold ${settings.theme === t.key ? "bg-accent text-accent-ink" : "bg-tile text-tile-ink"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={close}
          className="mt-2 min-h-12 w-full rounded-2xl bg-accent font-bold text-accent-ink">
          Fertig
        </button>
      </div>
    </dialog>
  );
}
