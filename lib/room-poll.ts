type Listener = () => void;

export type PollRuntime = {
  hidden: () => boolean;
  offline: () => boolean;
  setTimeout: (callback: Listener, delay: number) => unknown;
  clearTimeout: (timer: unknown) => void;
  listen: (event: "visibilitychange" | "online" | "offline", callback: Listener) => Listener;
};

const browserRuntime: PollRuntime = {
  hidden: () => document.hidden,
  offline: () => navigator.onLine === false,
  setTimeout: (callback, delay) => window.setTimeout(callback, delay),
  clearTimeout: (timer) => window.clearTimeout(timer as number),
  listen: (event, callback) => {
    const target = event === "visibilitychange" ? document : window;
    target.addEventListener(event, callback);
    return () => target.removeEventListener(event, callback);
  },
};

/** Schedule room reads; return true from a verified read to override OS network hints. */
export function startRoomPolling(
  read: (signal: AbortSignal) => Promise<void | boolean>,
  {
    interval,
    initialDelay = interval,
    onOffline,
    runtime = browserRuntime,
  }: {
    interval: number;
    initialDelay?: number;
    onOffline?: Listener;
    runtime?: PollRuntime;
  },
) {
  const controller = new AbortController();
  let stopped = false,
    running = false,
    wakePending = false,
    offline = runtime.offline(),
    networkEpoch = 0,
    timer: unknown;
  function clear() {
    if (timer !== undefined) runtime.clearTimeout(timer);
    timer = undefined;
  }
  function schedule(delay: number) {
    clear();
    if (!stopped) timer = runtime.setTimeout(() => void poll(), delay);
  }
  const cadence = () => (offline ? 15000 : runtime.hidden() ? 5000 : interval);
  async function poll() {
    timer = undefined;
    if (stopped || running) return;
    running = true;
    wakePending = false;
    const started = networkEpoch;
    try {
      if ((await read(controller.signal)) === true && !stopped) {
        if (started === networkEpoch) offline = false;
        else if (offline) onOffline?.();
      }
    } finally {
      running = false;
      if (!stopped) schedule(wakePending ? 0 : cadence());
    }
  }
  function wake() {
    if (stopped) return;
    if (running) wakePending = true;
    else schedule(0);
  }
  const remove = [
    runtime.listen("visibilitychange", () => {
      if (!runtime.hidden()) wake();
      else if (!running) schedule(cadence());
    }),
    runtime.listen("online", () => {
      networkEpoch++;
      offline = false;
      wake();
    }),
    runtime.listen("offline", () => {
      clear();
      networkEpoch++;
      offline = true;
      wakePending = false;
      onOffline?.();
      if (!running) schedule(15000);
    }),
  ];
  if (offline) onOffline?.();
  // navigator.onLine is only a hint (VPN/firewall/OS probes can be wrong).
  // Keep slow GET probes and allow an explicit return to the table to wake them.
  schedule(offline ? 15000 : initialDelay);
  return () => {
    stopped = true;
    clear();
    remove.forEach((off) => off());
    controller.abort();
  };
}
