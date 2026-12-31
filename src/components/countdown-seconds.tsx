"use client";
import { useEffect, useState } from "react";

// Keep wall-clock display updates inside this leaf, away from the whole table.
export function CountdownSeconds({ deadline }: { deadline: number }) {
  const [at, setAt] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const at = Date.now(),
        remaining = Math.max(0, deadline - at),
        seconds = Math.ceil(remaining / 1000);
      setAt(at);
      if (seconds > 0) timer = setTimeout(tick, remaining - (seconds - 1) * 1000);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);
  return <>{Math.max(0, Math.ceil((deadline - at) / 1000))}</>;
}
