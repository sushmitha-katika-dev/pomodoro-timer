import { useEffect, useRef, useState } from "react";

const DEFAULT_FOCUS_MIN = 25;
const DEFAULT_BREAK_MIN = 5;

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function PomodoroTimer() {
  const [focusMinutes, setFocusMinutes] = useState(DEFAULT_FOCUS_MIN);
  const [breakMinutes, setBreakMinutes] = useState(DEFAULT_BREAK_MIN);
  const [mode, setMode] = useState("focus"); // "focus" | "break"
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_FOCUS_MIN * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);

  const intervalRef = useRef(null);
  const endTimeRef = useRef(null);

  const clearTimerInterval = () => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleStart = () => {
    if (isRunning) return;

    const remainingMs = Math.max(0, secondsLeft) * 1000;
    endTimeRef.current = Date.now() + remainingMs;
    setIsRunning(true);
  };

  const handlePause = () => {
    if (!isRunning) return;

    clearTimerInterval();
    if (endTimeRef.current !== null) {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }
    endTimeRef.current = null;
    setIsRunning(false);
  };

  const handleReset = () => {
    clearTimerInterval();
    endTimeRef.current = null;
    setIsRunning(false);
    setMode("focus");
    setSecondsLeft(focusMinutes * 60);
  };

  const handleFocusMinutesChange = (e) => {
    const raw = e.target.value;
    if (raw === "") return;
    const val = Number(raw);
    if (Number.isNaN(val)) return;
    const clamped = Math.min(60, Math.max(1, Math.floor(val)));
    setFocusMinutes(clamped);
    if (!isRunning && mode === "focus") {
      setSecondsLeft(clamped * 60);
    }
  };

  const handleBreakMinutesChange = (e) => {
    const raw = e.target.value;
    if (raw === "") return;
    const val = Number(raw);
    if (Number.isNaN(val)) return;
    const clamped = Math.min(60, Math.max(1, Math.floor(val)));
    setBreakMinutes(clamped);
    if (!isRunning && mode === "break") {
      setSecondsLeft(clamped * 60);
    }
  };

  // Drift-free interval effect
  useEffect(() => {
    if (!isRunning) {
      clearTimerInterval();
      return undefined;
    }

    clearTimerInterval();
    intervalRef.current = setInterval(() => {
      if (endTimeRef.current === null) return;

      const remainingSeconds = Math.max(
        0,
        Math.ceil((endTimeRef.current - Date.now()) / 1000)
      );

      if (remainingSeconds <= 0) {
        const nextSeconds =
          mode === "focus" ? breakMinutes * 60 : focusMinutes * 60;

        if (mode === "focus") {
          setCompletedSessions((prev) => prev + 1);
        }

        setMode((currentMode) =>
          currentMode === "focus" ? "break" : "focus"
        );
        setSecondsLeft(nextSeconds);
        endTimeRef.current = Date.now() + nextSeconds * 1000;
      } else {
        setSecondsLeft((prev) => (prev !== remainingSeconds ? remainingSeconds : prev));
      }
    }, 250);

    return () => {
      clearTimerInterval();
    };
  }, [isRunning, mode, focusMinutes, breakMinutes]);

  // Update document.title while running
  useEffect(() => {
    const originalTitle = document.title;
    if (isRunning) {
      const label = mode === "focus" ? "Focus" : "Break";
      document.title = `${formatTime(secondsLeft)} • ${label}`;
    } else {
      document.title = "Pomodoro Timer";
    }

    return () => {
      document.title = originalTitle;
    };
  }, [isRunning, secondsLeft, mode]);

  // Guarantee cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimerInterval();
    };
  }, []);

  const activeDurationLabel =
    mode === "focus" ? `Focus (${focusMinutes}m)` : `Break (${breakMinutes}m)`;

  return (
    <div className="container">
      <main className="app">
        <h1>Pomodoro Timer</h1>

        <div className="meta">
          <span>
            Mode: <strong>{activeDurationLabel}</strong>
          </span>
          <span>Sessions: {completedSessions}</span>
        </div>

        <div className="clock" aria-live="polite">
          {formatTime(secondsLeft)}
        </div>

        <div className="actions">
          <button type="button" onClick={handleStart} disabled={isRunning}>
            Start
          </button>
          <button type="button" onClick={handlePause} disabled={!isRunning}>
            Pause
          </button>
          <button type="button" onClick={handleReset}>
            Reset
          </button>
        </div>

        <fieldset className="lengths">
          <legend>Custom Durations (1–60 min)</legend>
          <label>
            Focus minutes
            <input
              type="number"
              min={1}
              max={60}
              value={focusMinutes}
              onChange={handleFocusMinutesChange}
            />
          </label>
          <label>
            Break minutes
            <input
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={handleBreakMinutesChange}
            />
          </label>
        </fieldset>
      </main>
    </div>
  );
}