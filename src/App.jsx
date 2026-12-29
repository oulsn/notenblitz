import { useState, useEffect, useRef, useCallback } from "react";

/* ── Geometrie des Klaviersystems ──────────────────────────────────────────
   Beide Notensysteme stehen im Notensatz-Abstand von 2 Zwischenräumen.
   Dadurch läuft die Tonleiter durchgehend über beide Systeme und das
   mittlere C liegt als Hilfslinie genau in der Mitte.                     */

const LETTERS = ["H", "A", "G", "F", "E", "D", "C"];
const GAP = 14;                    // Abstand zweier Notenlinien
const TREBLE_TOP = 40;             // oberste Linie Violinschlüssel
const BASS_TOP = 124;              // oberste Linie Bassschlüssel
const MID_C = 110;                 // Hilfslinie mittleres C
const NOTE_X = 205;
const VIEW_W = 320;
const VIEW_H = 208;
const INK = "#1e2536";
const LINE = "#8b93a7";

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

// Timer: 1s Ruhephase nach Notenwechsel, danach 8s sichtbarer Countdown
const DELAY_MS = 1000;
const COUNTDOWN_MS = 8000;
const TOTAL_MS = DELAY_MS + COUNTDOWN_MS;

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
  const color = phase === "right" ? "#0e8f6f" : phase === "wrong" ? "#d63b5e" : INK;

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
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="w-full" role="img"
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

/* ── Auswahlrad ───────────────────────────────────────────────────────── */

const ITEM = 48;
const REPS = 7;                        // Tonleiter mehrfach untereinander
const CYCLE = LETTERS.length;
const CENTER = CYCLE * Math.floor(REPS / 2);
const WHEEL_ITEMS = Array.from({ length: CYCLE * REPS }, (_, i) => LETTERS[i % CYCLE]);

function Wheel({ value, onChange, locked }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(() => (CENTER + LETTERS.indexOf(value)) * ITEM);
  const raf = useRef(0);
  const idle = useRef(0);
  const shown = useRef(value);           // Note, auf der das Rad zuletzt stand

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = (CENTER + LETTERS.indexOf(value)) * ITEM;
    return () => clearTimeout(idle.current);
  }, []);

  // Auswahl von außen (Tastatur): Rad auf die neue Note stellen. Kam die
  // Änderung vom Drehen selbst, nichts tun – sonst ruckelt das Rad zurück.
  useEffect(() => {
    if (value === shown.current) return;
    shown.current = value;
    if (ref.current) ref.current.scrollTop = (CENTER + LETTERS.indexOf(value)) * ITEM;
  }, [value]);

  // Nach dem Ausrollen zurück in den mittleren Block – gleiche Note,
  // gleiches Bild, nur wieder Luft nach oben und unten.
  const recenter = () => {
    const el = ref.current;
    if (!el) return;
    const i = Math.round(el.scrollTop / ITEM);
    const target = CENTER + ((i % CYCLE) + CYCLE) % CYCLE;
    if (i === target) return;
    el.style.scrollSnapType = "none";
    el.scrollTop = target * ITEM;
    setPos(target * ITEM);
    requestAnimationFrame(() => {
      if (el) el.style.scrollSnapType = "";
    });
  };

  const onScroll = () => {
    clearTimeout(idle.current);
    idle.current = setTimeout(recenter, 180);
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const el = ref.current;
      if (!el) return;
      setPos(el.scrollTop);
      const i = Math.round(el.scrollTop / ITEM);
      const letter = LETTERS[((i % CYCLE) + CYCLE) % CYCLE];
      shown.current = letter;
      if (letter !== value) onChange(letter);
    });
  };

  return (
    <div className="relative select-none" style={{ height: ITEM * 5 }}>
      <div className="pointer-events-none absolute inset-x-3 rounded-2xl"
        style={{
          top: ITEM * 2, height: ITEM,
          background: "rgba(251,191,36,0.14)",
          borderTop: "2px solid #fbbf24", borderBottom: "2px solid #fbbf24",
        }} />
      <div ref={ref} onScroll={onScroll}
        className="hide-bar h-full snap-y snap-mandatory overflow-y-auto"
        style={{
          paddingTop: ITEM * 2, paddingBottom: ITEM * 2,
          perspective: "700px", pointerEvents: locked ? "none" : "auto",
        }}>
        {WHEEL_ITEMS.map((l, i) => {
          const d = i - pos / ITEM;
          if (Math.abs(d) > 3.2) return <div key={i} style={{ height: ITEM }} className="snap-center" />;
          const near = Math.abs(d) < 0.5;
          return (
            <div key={i} className="flex snap-center items-center justify-center" style={{ height: ITEM }}>
              <button type="button" onClick={() => ref.current?.scrollTo({ top: i * ITEM, behavior: "smooth" })}
                aria-label={`Note ${l} wählen`}
                className="rounded-xl px-6 py-1 text-3xl font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                style={{
                  transform: `rotateX(${Math.max(-72, Math.min(72, d * 24))}deg) scale(${Math.max(0.68, 1 - Math.abs(d) * 0.13)})`,
                  opacity: Math.max(0.2, 1 - Math.abs(d) * 0.34),
                  color: near ? "#fde68a" : "#e2e8f0",
                  fontFamily: "Georgia, 'Iowan Old Style', serif",
                }}>
                {l}
              </button>
            </div>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0"
        style={{ height: ITEM * 1.7, background: "linear-gradient(#1c2333, rgba(28,35,51,0))" }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{ height: ITEM * 1.7, background: "linear-gradient(rgba(28,35,51,0), #1c2333)" }} />
    </div>
  );
}

/* ── App ──────────────────────────────────────────────────────────────── */

export default function Notenschule() {
  const [progress, setProgress] = useState({});
  const [step, setStep] = useState(0);
  const [stats, setStats] = useState({ right: 0, wrong: 0, streak: 0, best: 0 });
  const [card, setCard] = useState(null);
  const [picked, setPicked] = useState("C");
  const [phase, setPhase] = useState("idle");
  const [mode, setMode] = useState("both");
  const [ready, setReady] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [roundId, setRoundId] = useState(0);
  const cardStartRef = useRef(Date.now());

  useEffect(() => {
    (async () => {
      let saved = null;
      try {
        const r = await window.storage.get(STORE_KEY);
        if (r?.value) saved = JSON.parse(r.value);
      } catch (e) {
        /* noch kein Fortschritt gespeichert */
      }
      const p = saved?.progress ?? {};
      const s = saved?.step ?? 0;
      const m = saved?.mode && MODES.some((x) => x.key === saved.mode) ? saved.mode : "both";
      const hs = saved?.highScore ?? 0;
      setProgress(p);
      setStep(s);
      setMode(m);
      setHighScore(hs);
      if (saved?.stats) setStats(saved.stats);
      setReady(true);
    })();
  }, []);

  const save = useCallback(async (progress, step, stats, mode, highScore) => {
    try {
      await window.storage.set(STORE_KEY, JSON.stringify({ progress, step, stats, mode, highScore }));
    } catch (e) {
      /* ohne Speicher läuft die Übung trotzdem weiter */
    }
  }, []);

  const check = () => {
    if (!card || phase !== "ask") return;
    const ok = picked === card.letter;
    const elapsed = Date.now() - cardStartRef.current;
    const late = timedOut || elapsed >= TOTAL_MS;

    const newStreak = ok ? stats.streak + 1 : 0;
    let points = 0;
    if (ok) {
      if (late) {
        points = BASE_POINTS;
      } else {
        const withinCountdown = Math.max(0, elapsed - DELAY_MS);
        const quartile = Math.min(3, Math.floor(withinCountdown / (COUNTDOWN_MS / 4)));
        const speedBonus = QUARTILE_BONUS[quartile];
        points = BASE_POINTS + speedBonus;
      }
    }
    const newScore = score + points;
    const newHighScore = Math.max(highScore, newScore);

    const box = ok ? Math.min(5, boxOf(progress, card.id) + 1) : 1;
    const nextProgress = { ...progress, [card.id]: { box, due: step + (ok ? INTERVAL[box] : 2) } };
    const nextStats = ok
      ? { ...stats, right: stats.right + 1, streak: newStreak, best: Math.max(stats.best, newStreak) }
      : { ...stats, wrong: stats.wrong + 1, streak: 0 };
    setProgress(nextProgress);
    setStep(step + 1);
    setStats(nextStats);
    setScore(newScore);
    setHighScore(newHighScore);
    setPhase(ok ? "right" : "wrong");
    save(nextProgress, step + 1, nextStats, mode, newHighScore);
  };

  const startRound = (nextCard) => {
    setCard(nextCard);
    setPhase("ask");
    setTimedOut(false);
    cardStartRef.current = Date.now();
    setRoundId((r) => r + 1);
  };

  const next = () => {
    startRound(pickNext(progress, step, card?.id, poolFor(mode)));
  };

  const changeMode = (key) => {
    if (key === mode) return;
    setMode(key);
    if (phase !== "idle") startRound(pickNext(progress, step, card?.id, poolFor(key)));
    save(progress, step, stats, key, highScore);
  };

  const reset = () => {
    const blank = { right: 0, wrong: 0, streak: 0, best: 0 };
    setProgress({});
    setStep(0);
    setStats(blank);
    setScore(0);
    setHighScore(0);
    // Auf dem Startbildschirm weiter auf „Beginnen“ warten
    if (phase !== "idle") startRound(pickNext({}, 0, null, poolFor(mode)));
    setAskReset(false);
    save({}, 0, blank, mode, 0);
  };

  useEffect(() => {
    if (phase !== "ask") return;
    const timer = setTimeout(() => setTimedOut(true), TOTAL_MS);
    return () => clearTimeout(timer);
  }, [phase, roundId]);

  useEffect(() => {
    if (phase === "ask" || phase === "idle") return;
    const timer = setTimeout(() => {
      next();
    }, phase === "wrong" ? 4000 : 2000);
    return () => clearTimeout(timer);
  }, [phase, card?.id]);

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toUpperCase();
      if (k === "ENTER" || k === " ") {
        e.preventDefault();
        phase === "ask" ? check() : next();
      } else if (phase === "ask" && LETTERS.includes(k)) {
        setPicked(k);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const activePool = poolFor(mode);
  const boxCounts = [1, 2, 3, 4, 5].map(
    (b) => activePool.filter((c) => boxOf(progress, c.id) === b).length
  );

  return (
    <div className="min-h-screen w-full px-4 py-6" style={{ background: "#131a29" }}>
      <style>{`
        .hide-bar{scrollbar-width:none;-ms-overflow-style:none}
        .hide-bar::-webkit-scrollbar{display:none}
        .note-in{animation:pop .28s cubic-bezier(.34,1.56,.64,1)}
        @keyframes pop{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
        .shake{animation:shake .4s}
        @keyframes shake{10%,90%{transform:translateX(-2px)}30%,70%{transform:translateX(4px)}50%{transform:translateX(-4px)}}
        .timer-fill{width:0%;animation:timerFill 8s linear 1s both}
        @keyframes timerFill{from{width:0%}to{width:100%}}
        @media (prefers-reduced-motion:reduce){.note-in,.shake{animation:none}.timer-fill{animation:none;width:100%}}
      `}</style>

      <div className="mx-auto w-full max-w-md">
        <header className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400/80">
            Notenschule
          </p>
        </header>

        <div className="mb-4 grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button key={m.key} onClick={() => changeMode(m.key)}
              className="rounded-xl px-1 py-2 text-center text-[11px] font-semibold leading-tight transition-colors"
              style={{
                background: mode === m.key ? "#fbbf24" : "#1c2333",
                color: mode === m.key ? "#0f172a" : "#94a3b8",
              }}>
              {m.label}
            </button>
          ))}
        </div>

        <div className={`rounded-3xl px-3 py-4 shadow-xl ${phase === "wrong" || (timedOut && phase === "ask") ? "shake" : ""}`}
          style={{ background: "#fbfaf6" }}>
          <GrandStaff note={card} phase={phase} />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: "#26304a" }}>
            <div key={roundId} className="timer-fill h-full rounded-full bg-amber-400"
              style={{ animationPlayState: phase === "ask" ? "running" : "paused" }} />
          </div>
          <span className="text-sm font-bold tabular-nums text-amber-300">{score} Pkt.</span>
        </div>

        <div className="flex h-14 items-center justify-center">
          {phase === "idle" && (
            <p className="text-center text-sm text-slate-400">
              Wähle oben welchen Notenschlüssel wir lernen wollen und bestätige unten.
            </p>
          )}
          {phase === "right" && (
            <p className="text-lg font-bold text-emerald-400">Richtig! Das ist ein {card.letter}.</p>
          )}
          {phase === "wrong" && (
            <p className="text-center text-lg font-bold text-rose-400">
              Das ist ein {card.letter} – du hattest {picked}.
            </p>
          )}
          {phase === "ask" && timedOut && (
            <p className="text-lg font-bold text-amber-400">Zeit abgelaufen</p>
          )}
          {phase === "ask" && !timedOut && (
            <p className="text-sm text-slate-400">Dreh das Rad auf den Notennamen.</p>
          )}
        </div>

        <div className="rounded-3xl p-2" style={{ background: "#1c2333" }}>
          <Wheel value={picked} onChange={setPicked} locked={phase !== "ask"} />
        </div>

        <button onClick={phase === "ask" ? check : next} disabled={!ready}
          className="mt-4 w-full rounded-2xl py-4 text-lg font-bold text-slate-900 transition-transform active:scale-[0.98] disabled:opacity-50"
          style={{
            background:
              phase === "ask" ? "#fbbf24" :
              phase === "right" ? "#34d399" :
              phase === "wrong" ? "#fb7185" : "#fbbf24",
          }}>
          {phase === "ask" ? `Prüfen: ${picked}` : phase === "idle" ? "Beginnen" : "Weiter"}
        </button>

        <section className="mt-6">
          <div className="mb-2 flex items-end justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Kartenkasten</h2>
            <div className="text-right">
              <p className="text-xs text-slate-400">
                {stats.right} richtig · Serie {stats.streak} (Rekord {stats.best})
              </p>
              <p className="text-xs font-bold text-amber-300">Highscore {highScore} Pkt.</p>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {boxCounts.map((n, i) => (
              <div key={i} className="rounded-xl py-2 text-center"
                style={{ background: i === 4 ? "#1f3b34" : "#1c2333" }}>
                <p className="text-lg font-bold" style={{ color: i === 4 ? "#6ee7b7" : "#cbd5e1" }}>{n}</p>
                <p className="text-[10px] text-slate-500">
                  {i === 0 ? "neu" : i === 4 ? "sitzt" : "Fach " + (i + 1)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-snug text-slate-500">
            Falsche Noten kommen gleich wieder, richtige wandern ein Fach weiter und werden
            später noch einmal abgefragt.
          </p>
          <div className="mt-4 text-center">
            {askReset ? (
              <span className="text-xs text-slate-400">
                Alles löschen?{" "}
                <button onClick={reset} className="font-bold text-rose-400">Ja</button>
                {" · "}
                <button onClick={() => setAskReset(false)} className="font-bold text-slate-300">Nein</button>
              </span>
            ) : (
              <button onClick={() => setAskReset(true)} className="text-xs text-slate-500 underline">
                Fortschritt zurücksetzen
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
