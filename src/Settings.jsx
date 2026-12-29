import { useEffect, useRef } from "react";

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 30;
export const ROUNDS = [10, 15, 20];     // Übungen pro Runde
export const DEFAULTS = { timed: true, seconds: 8, rounds: 20, theme: "dark", shake: true };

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
  if (ROUNDS.includes(raw?.rounds)) s.rounds = raw.rounds;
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

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)}
          className={`min-h-11 rounded-xl text-sm font-semibold ${value === o.key ? "bg-accent text-accent-ink" : "bg-tile text-tile-ink"}`}>
          {o.label}
        </button>
      ))}
    </div>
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
        <p>Übungen pro Runde</p>
        <Choice label="Übungen pro Runde" options={ROUNDS.map((n) => ({ key: n, label: n }))}
          value={settings.rounds} onChange={(rounds) => onChange({ rounds })} />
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
        <Choice label="Farbschema" options={THEMES} value={settings.theme}
          onChange={(theme) => onChange({ theme })} />
        <button type="button" onClick={close}
          className="mt-2 min-h-12 w-full rounded-2xl bg-accent font-bold text-accent-ink">
          Fertig
        </button>
      </div>
    </dialog>
  );
}
