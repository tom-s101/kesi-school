import { useCallback, useEffect, useRef, useState } from "react";

// status: "idle" | "dirty" | "saving" | "saved" | "error"
export function useAutosave(saveFn, { delay = 1200 } = {}) {
  const [status, setStatus] = useState("idle");
  const dirtyKeys = useRef(new Set());
  const timer = useRef(null);
  const savingRef = useRef(false);
  const saveFnRef = useRef(saveFn);
  saveFnRef.current = saveFn;

  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (dirtyKeys.current.size === 0 || savingRef.current) return;
    const keys = Array.from(dirtyKeys.current);
    dirtyKeys.current.clear();
    savingRef.current = true;
    setStatus("saving");
    try {
      await saveFnRef.current(keys);
      setStatus(dirtyKeys.current.size > 0 ? "dirty" : "saved");
    } catch (err) {
      keys.forEach((k) => dirtyKeys.current.add(k));
      setStatus("error");
      console.error("Autosave failed:", err.message);
    } finally {
      savingRef.current = false;
      if (dirtyKeys.current.size > 0) schedule();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, delay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, flush]);

  const markDirty = useCallback((key) => {
    dirtyKeys.current.add(key);
    setStatus("dirty");
    schedule();
  }, [schedule]);

  const reset = useCallback(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    dirtyKeys.current.clear();
    setStatus("idle");
  }, []);

  // Best-effort warning if someone closes the tab or navigates away with
  // changes still pending — the debounce window is short, but this covers
  // the edge case of closing right after the last keystroke.
  useEffect(() => {
    const handler = (e) => {
      if (dirtyKeys.current.size > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return { status, markDirty, flush, reset };
}
