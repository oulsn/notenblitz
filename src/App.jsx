import { useState, useEffect, useRef, useCallback } from "react";
import Settings, { DEFAULTS, ROUNDS, cleanSettings } from "./Settings.jsx";

/* ── Geometrie des Klaviersystems ──────────────────────────────────────────
   Beide Notensysteme stehen im Notensatz-Abstand von 2 Zwischenräumen.
   Dadurch läuft die Tonleiter durchgehend über beide Systeme und das
   mittlere C liegt als Hilfslinie genau in der Mitte.                     */

const LETTERS = ["C", "D", "E", "F", "G", "A", "H"];
const GAP = 14;                    // Abstand zweier Notenlinien
const TREBLE_TOP = 40;             // oberste Linie Violinschlüssel
const BASS_TOP = 124;              // oberste Linie Bassschlüssel
const MID_C = 110;                 // Hilfslinie mittleres C
const NOTE_X = 205;
const VIEW_W = 320;
const VIEW_H = 208;
const INK = "var(--staff)";
const LINE = "var(--line)";

const trebleLines = [0, 1, 2, 3, 4].map((i) => TREBLE_TOP + i * GAP);
const bassLines = [0, 1, 2, 3, 4].map((i) => BASS_TOP + i * GAP);

// [Notenname, y, Kennung] – ein Halbschritt der Leiter = GAP / 2
const TREBLE = [
  ["C", 110, "C4"], ["D", 103, "D4"], ["E", 96, "E4"], ["F", 89, "F4"],
  ["G", 82, "G4"], ["A", 75, "A4"], ["H", 68, "H4"], ["C", 61, "C5"],
  ["D", 54, "D5"], ["E", 47, "E5"], ["F", 40, "F5"], ["G", 33, "G5"],
  ["A", 26, "A5"], ["H", 19, "H5"],
];
const BASS = [
  ["G", 180, "G2"], ["A", 173, "A2"], ["H", 166, "H2"], ["C", 159, "C3"],
  ["D", 152, "D3"], ["E", 145, "E3"], ["F", 138, "F3"], ["G", 131, "G3"],
  ["A", 124, "A3"],
];

const CARDS = [
  ...TREBLE.map(([letter, y, o]) => ({ id: "V" + o, clef: "treble", letter, y })),
  ...BASS.map(([letter, y, o]) => ({ id: "B" + o, clef: "bass", letter, y })),
];

// Übungsauswahl: nur Violinschlüssel, nur Bassschlüssel, oder beides
const MODES = [
  { key: "both", label: "Beide" },
  { key: "treble", label: "Violinschlüssel" },
  { key: "bass", label: "Bassschlüssel" },
];
const poolFor = (mode) =>
  mode === "both" ? CARDS : CARDS.filter((c) => c.clef === mode);

/* ── Kartenkasten ─────────────────────────────────────────────────────── */

const INTERVAL = [0, 2, 5, 10, 18, 30];
const STORE_KEY = "notenschule-v1";
const boxOf = (p, id) => p[id]?.box ?? 1;

const SETTINGS_KEY = "notenschule-settings";
// Eigener Highscore je Rundenlänge, sonst wären sie nicht vergleichbar
const scoreKey = (rounds) => `notenschule-score-${rounds}`;
const NO_ROUND = { n: 0, right: 0, record: false };

// Timer: 1s Ruhephase nach Notenwechsel, danach sichtbarer Countdown
// (Länge aus den Einstellungen)
const DELAY_MS = 1000;

// Punkte: 10 Basis + Bonus nach Zeit-Viertel (0 nach Ablauf)
const BASE_POINTS = 10;
const QUARTILE_BONUS = [20, 15, 10, 5];
const STREAK_BONUS = 20; // aktuell ungenutzt – Streak-Bonus vorerst deaktiviert

function pickNext(progress, step, lastId, pool) {
  const due = pool.filter((c) => (progress[c.id]?.due ?? 0) <= step);
  let candidates = due.length ? due : pool;
  const without = candidates.filter((c) => c.id !== lastId);
  if (without.length) candidates = without;
  const minBox = Math.min(...candidates.map((c) => boxOf(progress, c.id)));
  const lowest = candidates.filter((c) => boxOf(progress, c.id) === minBox);
  return lowest[Math.floor(Math.random() * lowest.length)];
}

/* ── Schlüssel: Umrisse aus Bravura (SIL Open Font License) ──────────────
   Bravura ist die Referenzschrift für SMuFL, den offenen Standard für
   Notensatz-Zeichen (u. a. genutzt von MuseScore, Dorico, VexFlow).
   Die Pfade sind Font-Umrisse, keine Bilddaten – frei einbettbar.
   1 Notenlinien-Zwischenraum = 250 Font-Einheiten (SMuFL-Konvention),
   die G-Schlüssel-Baseline liegt auf der untersten Violinlinie, die
   F-Schlüssel-Baseline auf der F-Linie (2. von oben im Bassschlüssel). */

// Schlüssel etwas kleiner als die reine SMuFL-Konvention (GAP/250); der
// Translate-Punkt in den <g>-Transforms unten bleibt unverändert, daher
// bleibt die Verankerung auf G- bzw. F-Linie beim Skalieren exakt erhalten.
const CLEF_SIZE = 0.9;
const CLEF_SCALE = (GAP / 250) * CLEF_SIZE;

const G_CLEF_D =
  "M376 415C374 427 376 428 382 434C398 449 419 470 438 491C522 583 572 702 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C233 498 164 437 112 373C43 287 0 194 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 792 497 728 419 650C403 634 379 611 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z";

const F_CLEF_D =
  "M252 262C78 262 0 135 0 39C0 -41 42 -110 123 -110C186 -110 229 -66 229 -4C229 60 182 100 133 100C106 100 96 93 83 93C70 93 67 101 67 111C67 151 127 224 229 224C335 224 381 120 381 -37C381 -140 359 -260 297 -356C237 -449 134 -534 10 -605C1 -610 -5 -615 -5 -623C-5 -629 -1 -635 8 -635C13 -635 19 -633 25 -630C158 -565 286 -489 392 -375C479 -281 531 -159 531 -28C531 146 425 262 252 262ZM629 180C598 180 574 156 574 125C574 94 598 70 629 70C660 70 684 94 684 125C684 156 660 180 629 180ZM630 -71C599 -71 576 -94 576 -125C576 -156 599 -179 630 -179C661 -179 684 -156 684 -125C684 -94 661 -71 630 -71Z";

/* ── Notensystem ──────────────────────────────────────────────────────── */

function GrandStaff({ note, phase }) {
  const color = phase === "right" ? "var(--note-good)" : phase === "wrong" ? "var(--note-bad)" : INK;

  const ledgers = [];
  if (note) {
    const top = note.clef === "treble" ? TREBLE_TOP : BASS_TOP;
    const bottom = top + 4 * GAP;
    if (note.y <= top - GAP) for (let l = top - GAP; l >= note.y; l -= GAP) ledgers.push(l);
    if (note.y >= bottom + GAP) for (let l = bottom + GAP; l <= note.y; l += GAP) ledgers.push(l);
  }

  // Hälse zeigen von der Mittellinie des eigenen Systems weg
  const mid = note ? (note.clef === "treble" ? TREBLE_TOP : BASS_TOP) + 2 * GAP : 0;
  const up = note && note.y > mid;
  const stemX = note ? (up ? NOTE_X + 8.8 : NOTE_X - 8.8) : 0;

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="max-h-[34dvh] w-full" role="img"
      aria-label="Klaviersystem aus Violin- und Bassschlüssel">
      <g stroke={LINE} strokeWidth="1.4">
        {[...trebleLines, ...bassLines].map((y) => (
          <line key={y} x1="14" x2={VIEW_W - 15} y1={y} y2={y} />
        ))}
      </g>
      {/* Systemklammer und Schlussstrich verbinden beide Zeilen */}
      <line x1="14" x2="14" y1={TREBLE_TOP} y2={BASS_TOP + 4 * GAP} stroke={INK} strokeWidth="2.6" />
      <line x1={VIEW_W - 15} x2={VIEW_W - 15} y1={TREBLE_TOP} y2={BASS_TOP + 4 * GAP}
        stroke={INK} strokeWidth="3.5" />

      {/* Violinschlüssel: Baseline auf der untersten Notenlinie, Auge auf der G-Linie */}
      <g transform={`translate(18, ${TREBLE_TOP + 3 * GAP}) scale(${CLEF_SCALE}, ${-CLEF_SCALE})`}>
        <path d={G_CLEF_D} fill={INK} />
      </g>

      {/* Bassschlüssel: Baseline auf der F-Linie, Punkte umschließen sie */}
      <g transform={`translate(16, ${BASS_TOP + GAP}) scale(${CLEF_SCALE}, ${-CLEF_SCALE})`}>
        <path d={F_CLEF_D} fill={INK} />
      </g>

      {note && (
        <g className="note-in">
          {ledgers.map((l) => (
            <line key={l} x1={NOTE_X - 16} x2={NOTE_X + 16} y1={l} y2={l}
              stroke={color} strokeWidth="1.6" />
          ))}
          <ellipse cx={NOTE_X} cy={note.y} rx="9.5" ry="6.8" fill={color}
            transform={`rotate(-22 ${NOTE_X} ${note.y})`} />
          <line x1={stemX} x2={stemX} y1={note.y} y2={up ? note.y - 36 : note.y + 36}
            stroke={color} strokeWidth="2.6" />
        </g>
      )}
    </svg>
  );
}

/* ── Antwortfeld: Namensleiste und Klaviatur ──────────────────────────────
   Beide teilen sich denselben Platz. Erst wird der Name abgefragt, dann
   klappt die Klaviatur hoch. Sie zeigt eine Oktave, damit die Tasten auch
   auf dem Smartphone breit genug für Kinderfinger sind.                  */

const FLIP_MS = 350;
const CONFIRM_MS = 450;                // richtiger Name leuchtet grün, dann umklappen
const TAP_LOCK_MS = 300;               // schluckt Doppeltipper beim Umklappen
const BLACK_AFTER = [0, 1, 3, 4, 5];   // schwarze Taste rechts von C, D, F, G, A

// Farbe einer Antwortfläche nach der Auflösung
const verdict = (letter, answer, picked, done) =>
  !done ? null : letter === answer ? "var(--good-fill)" : letter === picked ? "var(--bad-fill)" : null;

function NameBar({ answer, picked, done, onPick }) {
  return (
    <div className="flex h-full items-center gap-1.5">
      {LETTERS.map((l) => (
        <button key={l} type="button" onClick={() => onPick(l)} aria-disabled={done}
          aria-label={`Note ${l}`}
          className="h-20 min-w-0 flex-1 touch-manipulation rounded-xl text-2xl font-bold transition-transform active:scale-95"
          style={{
            background: verdict(l, answer, picked, done) ?? "var(--tile)",
            color: verdict(l, answer, picked, done) ? "#0f172a" : "var(--tile-ink)",
            fontFamily: "Georgia, 'Iowan Old Style', serif",
          }}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Piano({ answer, picked, done, onPick }) {
  return (
    <div className="relative flex h-full">
      {LETTERS.map((l) => {
        const color = verdict(l, answer, picked, done);
        return (
          <button key={l} type="button" onClick={() => onPick(l)} aria-disabled={done}
            aria-label={`Taste ${l}`}
            className="flex min-w-0 flex-1 touch-manipulation items-end justify-center rounded-b-lg border border-(--line) pb-2 text-lg font-bold text-slate-900 active:brightness-90"
            style={{ background: color ?? "var(--paper)" }}>
            {color ? l : ""}
          </button>
        );
      })}
      {/* Nur zur Orientierung: Halbtöne werden nicht abgefragt, Tipper verpuffen */}
      {BLACK_AFTER.map((i) => (
        <div key={i} aria-hidden="true" className="absolute top-0 rounded-b-md"
          style={{
            left: `${((i + 1) / 7) * 100}%`, width: "8%", height: "58%",
            transform: "translateX(-50%)", background: INK,
          }} />
      ))}
    </div>
  );
}

/* ── App ──────────────────────────────────────────────────────────────── */

export default function Notenschule() {
  const [progress, setProgress] = useState({});
  const [step, setStep] = useState(0);
  const [stats, setStats] = useState({ right: 0, wrong: 0, streak: 0, best: 0 });
  const [card, setCard] = useState(null);
  const [picked, setPicked] = useState(null);
  const [part, setPart] = useState("name");   // "name" → "key"
  const [phase, setPhase] = useState("idle");
  const [mode, setMode] = useState("both");
  const [ready, setReady] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [highScores, setHighScores] = useState({});
  const [round, setRound] = useState(NO_ROUND);   // beantwortete Übungen der Runde
  const [roundId, setRoundId] = useState(0);
  const [settings, setSettings] = useState(DEFAULTS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { timed, seconds, theme, shake, rounds } = settings;
  const countdownMs = seconds * 1000;
  const totalMs = DELAY_MS + countdownMs;
  const waiting = phase === "idle" || phase === "finished";   // keine Runde aktiv
  const confirming = phase === "ask" && part === "name" && picked !== null;
  const openedWith = useRef(settings);
  const cardStartRef = useRef(0);
  const partStartRef = useRef(0);

  useEffect(() => {
    (async () => {
      let saved = null;
      try {
        const r = await window.storage.get(STORE_KEY);
        if (r?.value) saved = JSON.parse(r.value);
      } catch (e) {
        /* noch kein Fortschritt gespeichert */
      }
      try {
        const r = await window.storage.get(SETTINGS_KEY);
        if (r?.value) setSettings(cleanSettings(JSON.parse(r.value)));
      } catch {
        /* Standardeinstellungen */
      }
      const p = saved?.progress ?? {};
      const s = saved?.step ?? 0;
      const m = saved?.mode && MODES.some((x) => x.key === saved.mode) ? saved.mode : "both";
      const hs = {};
      for (const n of ROUNDS) {
        const r = await window.storage.get(scoreKey(n));
        hs[n] = Number(r?.value) || 0;
      }
      setProgress(p);
      setStep(s);
      setMode(m);
      setHighScores(hs);
      if (saved?.stats) setStats(saved.stats);
      setReady(true);
    })();
  }, []);

  const save = useCallback(async (progress, step, stats, mode) => {
    try {
      await window.storage.set(STORE_KEY, JSON.stringify({ progress, step, stats, mode }));
    } catch (e) {
      /* ohne Speicher läuft die Übung trotzdem weiter */
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const changeSettings = (patch) => {
    const nextSettings = { ...settings, ...patch };
    setSettings(nextSettings);
    window.storage.set(SETTINGS_KEY, JSON.stringify(nextSettings));
  };

  // Eine Karte gilt erst als gewusst, wenn Name und Taste stimmen.
  const answer = (letter) => {
    if (!card || phase !== "ask" || confirming) return;
    if (Date.now() - partStartRef.current < TAP_LOCK_MS) return;
    const ok = letter === card.letter;
    setPicked(letter);
    if (ok && part === "name") return;   // erst grün zeigen, dann umklappen
    const elapsed = Date.now() - cardStartRef.current;
    const late = timedOut || elapsed >= totalMs;

    const newStreak = ok ? stats.streak + 1 : 0;
    let points = 0;
    if (ok && timed) {
      if (late) {
        points = BASE_POINTS;
      } else {
        const withinCountdown = Math.max(0, elapsed - DELAY_MS);
        const quartile = Math.min(3, Math.floor(withinCountdown / (countdownMs / 4)));
        const speedBonus = QUARTILE_BONUS[quartile];
        points = BASE_POINTS + speedBonus;
      }
    }
    const newScore = score + points;
    const n = round.n + 1;
    // Nur vollständige Runden zählen für den Highscore
    const record = timed && n >= rounds && newScore > (highScores[rounds] ?? 0);
    if (record) {
      setHighScores({ ...highScores, [rounds]: newScore });
      window.storage.set(scoreKey(rounds), String(newScore));
    }
    setRound({ n, right: round.right + (ok ? 1 : 0), record });

    const box = ok ? Math.min(5, boxOf(progress, card.id) + 1) : 1;
    const nextProgress = { ...progress, [card.id]: { box, due: step + (ok ? INTERVAL[box] : 2) } };
    const nextStats = ok
      ? { ...stats, right: stats.right + 1, streak: newStreak, best: Math.max(stats.best, newStreak) }
      : { ...stats, wrong: stats.wrong + 1, streak: 0 };
    setProgress(nextProgress);
    setStep(step + 1);
    setStats(nextStats);
    setScore(newScore);
    setPhase(ok ? "right" : "wrong");
    save(nextProgress, step + 1, nextStats, mode);
  };

  const startRound = (nextCard) => {
    setCard(nextCard);
    setPhase("ask");
    setPart("name");
    setPicked(null);
    setTimedOut(false);
    cardStartRef.current = Date.now();
    partStartRef.current = Date.now();
    setRoundId((r) => r + 1);
  };

  const startGame = (key = mode, prog = progress, st = step) => {
    setRound(NO_ROUND);
    setScore(0);
    startRound(pickNext(prog, st, card?.id, poolFor(key)));
  };

  const next = () => {
    if (waiting) startGame();
    else if (round.n >= rounds) {
      setCard(null);
      setPhase("finished");
    } else startRound(pickNext(progress, step, card?.id, poolFor(mode)));
  };

  const start = (withTimer) => {
    changeSettings({ timed: withTimer });
    startGame();
  };

  const openSettings = () => {
    openedWith.current = settings;
    setSettingsOpen(true);
  };

  // Offene Einstellungen halten alles an. Danach beginnt die Note von vorn,
  // bei geänderten Wertungsregeln die ganze Runde.
  const closeSettings = () => {
    setSettingsOpen(false);
    if (waiting) return;
    const old = openedWith.current;
    if (["timed", "seconds", "rounds"].some((k) => old[k] !== settings[k])) startGame();
    else if (phase === "ask") startRound(card);
  };

  const changeMode = (key) => {
    if (key === mode) return;
    setMode(key);
    if (!waiting) startGame(key);
    save(progress, step, stats, key);
  };

  const reset = () => {
    const blank = { right: 0, wrong: 0, streak: 0, best: 0 };
    setProgress({});
    setStep(0);
    setStats(blank);
    setHighScores({});
    ROUNDS.forEach((n) => window.storage.delete(scoreKey(n)));
    // Auf dem Startbildschirm weiter auf die Auswahl warten
    if (waiting) setPhase("idle");
    else startGame(mode, {}, 0);
    setAskReset(false);
    save({}, 0, blank, mode);
  };

  useEffect(() => {
    if (!confirming || settingsOpen) return;
    const timer = setTimeout(() => {
      setPart("key");
      partStartRef.current = Date.now();
    }, CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [confirming, settingsOpen]);

  useEffect(() => {
    if (phase !== "ask" || !timed || settingsOpen) return;
    const timer = setTimeout(() => setTimedOut(true), totalMs);
    return () => clearTimeout(timer);
  }, [phase, roundId, timed, totalMs, settingsOpen]);

  useEffect(() => {
    if (phase === "ask" || waiting || settingsOpen) return;
    const timer = setTimeout(() => {
      next();
    }, phase === "wrong" ? 4000 : 2000);
    return () => clearTimeout(timer);
  }, [phase, card?.id, settingsOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (settingsOpen || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (k === "ENTER" || k === " ") {
        // Fokussierte Buttons lösen selbst aus
        if (!ready || phase === "ask" || e.target.closest?.('button:not([aria-disabled="true"])')) return;
        e.preventDefault();
        next();
      } else if (LETTERS.includes(k)) {
        answer(k);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const done = phase === "right" || phase === "wrong";
  const late = timedOut && phase === "ask";
  const question = part === "name"
    ? "Wie heißt die Note?"
    : `Wo liegt das ${card?.letter} auf der Klaviatur?`;

  const activePool = poolFor(mode);
  const boxCounts = [1, 2, 3, 4, 5].map(
    (b) => activePool.filter((c) => boxOf(progress, c.id) === b).length
  );

  return (
    <div className="min-h-dvh w-full bg-page px-4 py-3">
      <style>{`
        .note-in{animation:pop .28s cubic-bezier(.34,1.56,.64,1)}
        @keyframes pop{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
        .shake{animation:shake .4s}
        @keyframes shake{10%,90%{transform:translateX(-2px)}30%,70%{transform:translateX(4px)}50%{transform:translateX(-4px)}}
        .timer-fill{width:0%;animation:timerFill linear 1s both}
        @keyframes timerFill{from{width:0%}to{width:100%}}
        .flip{perspective:900px}
        .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transition:transform ${FLIP_MS}ms ease}
        @media (prefers-reduced-motion:reduce){.face{transition:none}.note-in,.shake{animation:none}.timer-fill{animation:none;width:100%}}
      `}</style>

      <div className="mx-auto w-full max-w-md">
        <header className="mb-1 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-hi">
            Notenschule
          </p>
          <button type="button" onClick={openSettings} aria-label="Einstellungen"
            className="-my-2 -mr-3 flex h-11 w-11 items-center justify-center text-muted">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h7M17 7h3M4 17h3M13 17h7" />
              <circle cx="14" cy="7" r="3" /><circle cx="10" cy="17" r="3" />
            </svg>
          </button>
        </header>

        <div className="mb-3 grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button key={m.key} onClick={() => changeMode(m.key)}
              className={`rounded-xl px-1 py-2 text-center text-[11px] font-semibold leading-tight transition-colors ${mode === m.key ? "bg-accent text-accent-ink" : "bg-panel text-muted"}`}>
              {m.label}
            </button>
          ))}
        </div>

        <div className={`rounded-3xl bg-paper px-3 py-1 shadow-xl ${shake && (phase === "wrong" || late) ? "shake" : ""}`}>
          <GrandStaff note={card} phase={phase} />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <span className={`text-sm font-bold tabular-nums text-muted ${waiting ? "invisible" : ""}`}>
            {Math.min(rounds, round.n + (phase === "ask" ? 1 : 0))}/{rounds}
          </span>
          <div className={`h-2.5 flex-1 overflow-hidden rounded-full bg-track ${timed ? "" : "invisible"}`}>
            <div key={roundId} className="timer-fill h-full rounded-full bg-accent"
              style={{ animationDuration: `${seconds}s`, animationPlayState: phase === "ask" && !settingsOpen ? "running" : "paused" }} />
          </div>
          <span className={`text-sm font-bold tabular-nums text-hi ${timed ? "" : "invisible"}`}>{score} Pkt.</span>
        </div>

        <div className="flex h-13 items-center justify-center gap-3" aria-live="polite">
          {phase === "idle" && (
            <p className="text-center text-sm text-muted">
              Wähle oben den Notenschlüssel und unten, wie du üben möchtest.
            </p>
          )}
          {phase === "finished" && (
            <p className="text-center font-bold text-good">
              Geschafft! {round.right} von {round.n} richtig
              {timed && `, ${score} Punkte`}.{round.record && " Neuer Highscore!"}
            </p>
          )}
          {confirming && (
            <p className="font-bold text-good">Richtig, ein {card.letter}!</p>
          )}
          {phase === "ask" && !confirming && (
            <p className={`text-center text-sm ${late ? "font-bold text-hi" : "text-text"}`}>
              {late && "Zeit abgelaufen. "}{question}
            </p>
          )}
          {phase === "right" && (
            <p className="font-bold text-good">Richtig! Das ist ein {card.letter}.</p>
          )}
          {phase === "wrong" && (
            <p className="text-sm font-bold text-bad">
              {part === "name"
                ? `Das ist ein ${card.letter} – du hattest ${picked}.`
                : `Das war die Taste ${picked} – das ${card.letter} liegt hier.`}
            </p>
          )}
          {done && (
            <button onClick={next}
              className="shrink-0 touch-manipulation rounded-xl px-4 py-2 text-sm font-bold text-slate-900"
              style={{ background: phase === "right" ? "var(--good-fill)" : "var(--bad-fill)" }}>
              Weiter
            </button>
          )}
        </div>

        <div className="h-40 rounded-3xl bg-panel p-2">
          {waiting ? (
            <div className="grid h-full grid-cols-2 gap-2">
              {[[false, "Ohne Zeit", "in Ruhe üben"], [true, "Mit Zeit", "Punkte sammeln"]].map(([t, title, hint]) => (
                <button key={title} onClick={() => start(t)} disabled={!ready}
                  className={`touch-manipulation rounded-2xl transition-transform active:scale-[0.98] disabled:opacity-50 ${t === timed ? "bg-accent text-accent-ink" : "bg-tile text-tile-ink"}`}>
                  <span className="block text-xl font-bold">{title}</span>
                  <span className="text-sm">{hint}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flip relative h-full">
              <div className="face" inert={part !== "name"}
                style={{ transform: part === "name" ? "none" : "rotateX(180deg)" }}>
                <NameBar answer={card.letter} picked={picked} done={done || confirming} onPick={answer} />
              </div>
              <div className="face" inert={part !== "key"}
                style={{ transform: part === "key" ? "none" : "rotateX(-180deg)" }}>
                <Piano answer={card.letter} picked={picked} done={done} onPick={answer} />
              </div>
            </div>
          )}
        </div>

        <section className="mt-3">
          <div className="mb-2 flex items-end justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">Kartenkasten</h2>
            <div className="text-right">
              <p className="text-xs text-muted">
                {stats.right} richtig · Serie {stats.streak} (Rekord {stats.best})
              </p>
              {timed && <p className="text-xs font-bold text-hi">Highscore ({rounds}er): {highScores[rounds] ?? 0} Pkt.</p>}
            </div>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {boxCounts.map((n, i) => (
              <div key={i} className="rounded-xl py-2 text-center"
                style={{ background: i === 4 ? "var(--known)" : "var(--panel)" }}>
                <p className="text-lg font-bold" style={{ color: i === 4 ? "var(--known-ink)" : "var(--text)" }}>{n}</p>
                <p className="text-[10px] text-faint">
                  {i === 0 ? "neu" : i === 4 ? "sitzt" : "Fach " + (i + 1)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-snug text-faint">
            Falsche Noten kommen gleich wieder, richtige wandern ein Fach weiter und werden
            später noch einmal abgefragt.
          </p>
          <div className="mt-4 text-center">
            {askReset ? (
              <span className="text-xs text-muted">
                Alles löschen?{" "}
                <button onClick={reset} className="font-bold text-bad">Ja</button>
                {" · "}
                <button onClick={() => setAskReset(false)} className="font-bold text-text">Nein</button>
              </span>
            ) : (
              <button onClick={() => setAskReset(true)} className="text-xs text-faint underline">
                Fortschritt zurücksetzen
              </button>
            )}
          </div>
        </section>
      </div>
      <Settings open={settingsOpen} settings={settings} onChange={changeSettings} onClose={closeSettings} />
    </div>
  );
}
