async (page, { base, runId, baseline = false }) => {
  const url = new URL(base);
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(url.hostname) || !url.port)
    throw Error("Room sync gate is local only");
  const browser = page.context().browser();
  const results = [];
  for (const game of ["isle", "world", "avalon", "sanguosha"]) {
    const contexts = [
      await browser.newContext({ viewport: { width: 1366, height: 768 } }),
      await browser.newContext({ viewport: { width: 1366, height: 768 } }),
    ];
    const api = "/api/" + (game === "isle" ? "game" : game);
    const errors = [];
    try {
      const observer = await contexts[0].newPage();
      observer.on("pageerror", (error) => errors.push(error.message));
      await observer.addInitScript(
        ({ api }) => {
          // Keep automated seats quiet without changing the site's default sound setting.
          localStorage.setItem("isle-sound", "false");
          localStorage.setItem("avalon-sound", "off");
          window.__syncGate = { hidden: false, reads: [], writes: 0, active: 0, maxActive: 0 };
          // Exercise the visibility event path explicitly; this is not an OS tab-switch claim.
          Object.defineProperty(document, "hidden", { get: () => window.__syncGate.hidden });
          const original = window.fetch;
          window.fetch = async function (...args) {
            const input = args[0],
              init = args[1];
            const target = new URL(typeof input === "string" ? input : input.url, location.href);
            if (target.pathname !== api) return original.apply(this, args);
            const state = window.__syncGate;
            if ((init?.method ?? "GET") !== "GET") {
              state.writes++;
              return original.apply(this, args);
            }
            const entry = { at: Date.now(), since: target.searchParams.get("since"), status: null };
            state.reads.push(entry);
            state.active++;
            state.maxActive = Math.max(state.maxActive, state.active);
            try {
              const response = await original.apply(this, args);
              entry.status = response.status;
              return response;
            } finally {
              state.active--;
            }
          };
        },
        { api },
      );
      const host = `Sync-${runId}`,
        peer = `Peer-${runId}`;
      async function post(index, body) {
        const response = await contexts[index].request.post(base + api, {
          headers: { Origin: base },
          data: body,
        });
        const data = await response.json();
        if (!response.ok()) throw Error(`${game}: ${data.error ?? response.status()}`);
        return data.room ?? data.game;
      }
      const initial = await post(0, {
        operation: "create",
        name: host,
        ...(game === "sanguosha" ? {} : { capacity: game === "avalon" ? 5 : 3 }),
        ...(game === "isle" ? { turnSeconds: 0, stepSeconds: 60 } : {}),
      });
      const code = initial.code;
      if (game === "sanguosha") {
        await contexts[0].addInitScript(
          ({ host, code }) => {
            localStorage.setItem("sgs-name", host);
            localStorage.setItem("sgs-room", code);
          },
          { host, code },
        );
      }
      const path = game === "sanguosha" ? "/sanguosha" : "/?game=" + game;
      await observer.goto(base + path + (path.includes("?") ? "&" : "?") + "room=" + code);
      if (game === "sanguosha")
        await observer.getByRole("button", { name: /回到上次棋桌/ }).click();
      const quiet = await observer.evaluate(
        () =>
          localStorage.getItem("isle-sound") === "false" &&
          localStorage.getItem("avalon-sound") === "off",
      );
      if (!quiet) throw Error(`${game}: isolated test sound preferences were not disabled`);
      await observer.waitForFunction(
        (code) => document.body.innerText.replace(/\s/g, "").includes(code),
        code,
      );
      await observer.waitForFunction(() => window.__syncGate.reads.some((r) => r.since !== null));
      await observer.evaluate(() => {
        window.__syncGate.hidden = true;
        document.dispatchEvent(new Event("visibilitychange"));
      });
      const beforeHiddenRead = await observer.evaluate(() => window.__syncGate.reads.length);
      await observer.waitForFunction(
        (before) => {
          const state = window.__syncGate;
          return state.reads.length > before && state.active === 0;
        },
        beforeHiddenRead,
        { timeout: 8000 },
      );
      await post(1, { operation: "join", code, name: peer });
      if ((await observer.locator("body").innerText()).includes(peer))
        throw Error(`${game}: the hidden read was not held behind its next interval`);
      const wakeAt = await observer.evaluate(() => {
        const at = Date.now();
        window.__syncGate.hidden = false;
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("online"));
        return at;
      });
      await observer.getByText(peer, { exact: false }).first().waitFor({ timeout: 7000 });
      const woke = await observer.evaluate((at) => {
        const state = window.__syncGate;
        return { delay: state.reads.find((r) => r.at >= at)?.at - at, maxActive: state.maxActive };
      }, wakeAt);
      if (!baseline && (!(woke.delay < 750) || woke.maxActive !== 1))
        throw Error(`${game}: foreground wake ${JSON.stringify(woke)}`);

      // A real browser offline/online event must recover without resubmitting an action.
      await contexts[0].setOffline(true);
      await observer.waitForTimeout(100);
      const offlineReads = await observer.evaluate(() => window.__syncGate.reads.length);
      const joined = await contexts[1].request.get(base + api + "?code=" + code);
      const joinedBody = await joined.json();
      const view = joinedBody.room ?? joinedBody.game;
      await post(1, {
        operation: "action",
        code,
        revision: view.revision,
        requestId: crypto.randomUUID(),
        action: { type: "ready", ready: true },
      });
      if (!baseline) {
        await observer.waitForTimeout(1700);
        if (await observer.evaluate((n) => window.__syncGate.reads.length !== n, offlineReads))
          throw Error(`${game}: still polling while known offline`);
      }
      const onlineAt = Date.now();
      await contexts[0].setOffline(false);
      await observer.waitForFunction(
        (at) => window.__syncGate.reads.some((r) => r.at >= at && r.status !== null),
        onlineAt,
        { timeout: 7000 },
      );
      const recovered = await observer.evaluate(
        (at) => window.__syncGate.reads.find((r) => r.at >= at).at - at,
        onlineAt,
      );
      if (!baseline && recovered >= 750) throw Error(`${game}: reconnect waited ${recovered}ms`);

      // Leave the local view, then deliver both wake events: no old room may return.
      await observer.locator(".game-brand").first().click();
      await observer.waitForTimeout(100);
      const leftReads = await observer.evaluate(() => window.__syncGate.reads.length);
      await observer.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("online"));
      });
      await observer.waitForTimeout(1800);
      const final = await observer.evaluate(() => ({
        count: window.__syncGate.reads.length,
        writes: window.__syncGate.writes,
        maxActive: window.__syncGate.maxActive,
        hasRoom: new URL(location.href).searchParams.has("room"),
      }));
      if (final.count !== leftReads || final.hasRoom || final.maxActive !== 1)
        throw Error(`${game}: left-room cleanup ${JSON.stringify(final)}`);
      const expectedWrites = game === "sanguosha" ? 1 : 0; // Explicit restore only.
      if (final.writes !== expectedWrites)
        throw Error(`${game}: recovery generated an unexpected POST`);
      if (errors.length) throw Error(errors.join("\n"));
      results.push({
        game,
        code,
        foregroundReadDelayMs: woke.delay,
        onlineReadDelayMs: recovered,
        maxConcurrentReads: final.maxActive,
        noReplay: true,
        testSoundDisabled: quiet,
        leftRoomStaysClosed: true,
        errors,
      });
    } finally {
      await Promise.all(contexts.map((context) => context.close()));
    }
  }
  return { visibilityIsEventLevel: true, actualBrowserOffline: true, baseline, games: results };
};
