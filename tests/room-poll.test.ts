import test from "node:test";
import assert from "node:assert/strict";
import { startRoomPolling, type PollRuntime } from "../src/lib/room-poll";

function clock() {
  let now = 0,
    id = 0,
    hidden = false,
    offline = false;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const listeners = new Map<string, Set<() => void>>();
  const runtime: PollRuntime = {
    hidden: () => hidden,
    offline: () => offline,
    setTimeout(callback, delay) {
      timers.set(++id, { at: now + delay, callback });
      return id;
    },
    clearTimeout: (key) => void timers.delete(key as number),
    listen(event, callback) {
      const group = listeners.get(event) ?? new Set<() => void>();
      group.add(callback);
      listeners.set(event, group);
      return () => void group.delete(callback);
    },
  };
  return {
    runtime,
    get now() {
      return now;
    },
    get pending() {
      return timers.size;
    },
    get listeners() {
      return [...listeners.values()].reduce((n, group) => n + group.size, 0);
    },
    event(event: "visibilitychange" | "online" | "offline", value?: boolean) {
      if (event === "visibilitychange") hidden = value ?? false;
      if (event === "offline") offline = true;
      if (event === "online") offline = false;
      listeners.get(event)?.forEach((callback) => callback());
    },
    async advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...timers]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].callback();
        await Promise.resolve();
        await Promise.resolve();
      }
      now = end;
    },
  };
}

test("room polling keeps the existing initial, foreground and hidden cadence", async () => {
  const env = clock(),
    reads: number[] = [];
  const stop = startRoomPolling(
    async () => {
      reads.push(env.now);
    },
    {
      interval: 1500,
      initialDelay: 800,
      runtime: env.runtime,
    },
  );
  await env.advance(799);
  assert.deepEqual(reads, []);
  await env.advance(1501);
  assert.deepEqual(reads, [800, 2300]);
  env.event("visibilitychange", true);
  await env.advance(4999);
  assert.equal(reads.length, 2);
  await env.advance(5001);
  assert.deepEqual(reads, [800, 2300, 7300, 12300]);
  stop();
});

test("returning to the table coalesces visibility and online signals into a fresh read", async () => {
  const env = clock(),
    reads: number[] = [];
  const stop = startRoomPolling(
    async () => {
      reads.push(env.now);
    },
    {
      interval: 1200,
      runtime: env.runtime,
    },
  );
  env.event("visibilitychange", true);
  await env.advance(50);
  env.event("visibilitychange", false);
  env.event("online");
  env.event("visibilitychange", false);
  await env.advance(0);
  assert.deepEqual(reads, [50]);
  assert.equal(env.pending, 1);
  await env.advance(1200);
  assert.deepEqual(reads, [50, 1250]);
  stop();
});

test("wake signals never overlap an in-flight read and request only one catch-up", async () => {
  const env = clock();
  let reads = 0,
    release: (() => void) | undefined;
  const stop = startRoomPolling(
    async () => {
      reads++;
      if (reads === 1)
        await new Promise<void>((resolve) => {
          release = resolve;
        });
    },
    { interval: 1000, runtime: env.runtime },
  );
  await env.advance(1000);
  env.event("online");
  env.event("visibilitychange", false);
  env.event("online");
  await env.advance(8000);
  assert.equal(reads, 1);
  assert.equal(env.pending, 0);
  release!();
  await Promise.resolve();
  await Promise.resolve();
  await env.advance(0);
  assert.equal(reads, 2);
  await env.advance(999);
  assert.equal(reads, 2);
  await env.advance(1);
  assert.equal(reads, 3);
  stop();
});

test("known offline backs off reads, reports connection state and resumes immediately", async () => {
  const env = clock();
  let reads = 0,
    offline = 0;
  const stop = startRoomPolling(
    async () => {
      reads++;
    },
    {
      interval: 1300,
      runtime: env.runtime,
      onOffline: () => {
        offline++;
      },
    },
  );
  env.event("offline");
  await env.advance(10000);
  assert.equal(reads, 0);
  assert.equal(offline, 1);
  assert.equal(env.pending, 1);
  env.event("online");
  await env.advance(0);
  assert.equal(reads, 1);
  stop();
});

test("an initially offline room backs off before an immediate online wake", async () => {
  const env = clock();
  env.event("offline");
  let reads = 0,
    offline = 0;
  const stop = startRoomPolling(
    async () => {
      reads++;
    },
    {
      interval: 1000,
      runtime: env.runtime,
      onOffline: () => {
        offline++;
      },
    },
  );
  assert.equal(offline, 1);
  await env.advance(10000);
  assert.equal(reads, 0);
  env.event("online");
  await env.advance(0);
  assert.equal(reads, 1);
  stop();
});

test("a false offline hint still probes without requiring an online event", async () => {
  const env = clock(),
    reads: number[] = [];
  env.event("offline");
  const stop = startRoomPolling(
    async () => {
      reads.push(env.now);
    },
    {
      interval: 1000,
      runtime: env.runtime,
    },
  );
  await env.advance(45000);
  assert.deepEqual(reads, [15000, 30000, 45000]);
  stop();
});

test("a successful real read restores normal cadence despite a false OS offline hint", async () => {
  const env = clock(),
    reads: number[] = [];
  env.event("offline");
  const stop = startRoomPolling(
    async () => {
      reads.push(env.now);
      return true;
    },
    {
      interval: 1000,
      runtime: env.runtime,
    },
  );
  await env.advance(17000);
  assert.deepEqual(reads, [15000, 16000, 17000]);
  stop();
});

test("a late successful response cannot override a newer offline event", async () => {
  const env = clock();
  let reads = 0,
    release: (() => void) | undefined;
  const stop = startRoomPolling(
    async () => {
      reads++;
      if (reads === 1)
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      return true;
    },
    { interval: 1000, runtime: env.runtime },
  );
  await env.advance(1000);
  env.event("offline");
  release!();
  await Promise.resolve();
  await Promise.resolve();
  await env.advance(14999);
  assert.equal(reads, 1);
  await env.advance(1);
  assert.equal(reads, 2);
  await env.advance(1000);
  assert.equal(reads, 3);
  stop();
});

test("returning to the table probes immediately even when the OS offline hint stays false", async () => {
  const env = clock();
  env.event("offline");
  let reads = 0;
  const stop = startRoomPolling(
    async () => {
      reads++;
    },
    {
      interval: 1000,
      runtime: env.runtime,
    },
  );
  env.event("visibilitychange", true);
  await env.advance(50);
  env.event("visibilitychange", false);
  await env.advance(0);
  assert.equal(reads, 1);
  await env.advance(15000);
  assert.equal(reads, 2);
  stop();
});

test("leaving aborts the read and removes timers and event handlers even after late completion", async () => {
  const env = clock();
  let signal: AbortSignal | undefined,
    release: (() => void) | undefined,
    reads = 0;
  const stop = startRoomPolling(
    async (s) => {
      signal = s;
      reads++;
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    },
    { interval: 1000, runtime: env.runtime },
  );
  await env.advance(1000);
  env.event("online");
  stop();
  stop();
  assert.equal(signal?.aborted, true);
  assert.equal(env.listeners, 0);
  assert.equal(env.pending, 0);
  release!();
  await Promise.resolve();
  await Promise.resolve();
  env.event("online");
  env.event("visibilitychange", false);
  await env.advance(10000);
  assert.equal(reads, 1);
  assert.equal(env.pending, 0);
});
