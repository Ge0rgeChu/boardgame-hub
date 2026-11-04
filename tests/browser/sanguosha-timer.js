async (page, config) => {
  const { base, runId, evidence } = config;
  const origin = new URL(base);
  if (
    origin.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(origin.hostname) ||
    !origin.port ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash ||
    origin.username ||
    origin.password ||
    new URL(page.url()).origin !== origin.origin ||
    !/^[a-f\d]{8}$/.test(runId)
  )
    throw Error("Timer gate requires this run's exact local browser origin");
  const browser = page.context().browser();
  const contexts = [page.context()];
  const pages = [page];
  const errors = [];
  const posts = [];
  let code;
  try {
    for (let i = 1; i < 5; i++) {
      contexts.push(await browser.newContext({ viewport: { width: 1366, height: 768 } }));
      pages.push(await contexts[i].newPage());
    }
    async function post(i, body) {
      const response = await contexts[i].request.post(base + "/api/sanguosha", {
        headers: { Origin: base },
        data: body,
      });
      const result = await response.json();
      if (!response.ok()) throw Error(result.error || String(response.status()));
      return result.room;
    }
    async function read(i = 0) {
      const response = await contexts[i].request.get(base + "/api/sanguosha?code=" + code);
      if (!response.ok()) throw Error("Owned timer room read failed");
      return (await response.json()).room;
    }
    async function act(i, action) {
      const view = await read(i);
      return post(i, {
        operation: "action",
        code,
        revision: view.revision,
        requestId: crypto.randomUUID(),
        action,
      });
    }
    code = (await post(0, { operation: "create", name: `Timer-${runId}-0` })).code;
    for (let i = 1; i < 5; i++)
      await post(i, { operation: "join", code, name: `Timer-${runId}-${i}` });
    await act(0, { type: "settings", turnSeconds: 30 });
    for (let i = 0; i < 5; i++) {
      pages[i].on("pageerror", (error) => errors.push(error.message));
      pages[i].on("request", (request) => {
        if (request.method() === "POST" && request.url() === base + "/api/sanguosha") {
          const body = request.postDataJSON();
          if (body.action?.type === "timeout")
            posts.push({ index: i, revision: body.revision, at: Date.now() });
        }
      });
      await pages[i].setViewportSize({ width: 1366, height: 768 });
      await pages[i].goto(base + "/sanguosha?room=" + code);
      await pages[i].locator("body").ariaSnapshot();
      await pages[i]
        .getByRole("textbox", { name: "你的昵称", exact: true })
        .fill(`Timer-${runId}-${i}`);
      await pages[i].getByRole("button", { name: "加入房间", exact: true }).click();
      await pages[i].getByRole("heading", { name: "等朋友入座", exact: true }).waitFor();
    }
    for (let i = 0; i < 5; i++) await act(i, { type: "ready", ready: true });
    const started = await act(0, { type: "start" });
    const views = await Promise.all(contexts.map((_, i) => read(i)));
    const lord = views.findIndex((view) => view.offers.length === 5);
    if (lord < 0 || views.some((view, i) => i !== lord && view.offers.length))
      throw Error("Selection privacy failed");
    for (const ownPage of pages) await ownPage.locator("[role=timer]").waitFor();
    // Keep all other real clients running while the waiting player goes home.
    await pages[lord].getByRole("button", { name: "返回首页（保留座位）", exact: true }).click();
    await pages[lord].getByRole("button", { name: /回到上次棋桌/ }).waitFor();
    const observer = pages.find((_, i) => i !== lord);
    await observer.waitForFunction(
      () => document.querySelectorAll(".sg-mode-selection .sg-generals button").length === 3,
      null,
      { timeout: 45000 },
    );
    let view = await read();
    if (
      view.revision !== started.revision + 1 ||
      !view.players.find((s) => s.role === "lord").general
    )
      throw Error("Fallback advanced incorrectly");
    const fallback = posts.filter((item) => item.revision === started.revision);
    if (
      !fallback.length ||
      fallback.some((item) => item.index === lord || item.at < started.deadline + 2400)
    )
      throw Error("Waiting-player fallback timing changed");
    await pages[lord].getByRole("button", { name: /回到上次棋桌/ }).click();
    await pages[lord].locator("[role=timer]").waitFor();
    const secondDeadline = view.deadline;
    await pages[lord].locator(".sg-request-dock").waitFor({ timeout: 45000 });
    view = await read(lord);
    if (
      view.phase !== "active" ||
      view.game.turn !== view.you ||
      view.game.phase !== "play" ||
      view.game.pending
    )
      throw Error("Second timeout did not enter ordinary lord play");
    const playRevision = view.revision;
    const playDeadline = view.deadline;
    if (Math.abs(playDeadline - view.serverNow - 60000) > 4000)
      throw Error("Play time was not doubled");
    const own = (v) => v.game.players.find((p) => p.id === v.you);
    if (own(view).handCount !== 6 || contexts.length !== 5) throw Error("Initial hand incorrect");
    await pages[lord].waitForFunction(
      () => document.querySelector(".sg-request-dock")?.dataset.kind === "discard",
      null,
      { timeout: 70000 },
    );
    view = await read(lord);
    if (
      view.revision !== playRevision + 1 ||
      view.game.phase !== "discard" ||
      own(view).handCount !== 6
    )
      throw Error("Play timeout did not open mandatory discard");
    const discardRevision = view.revision;
    const discardDeadline = view.deadline;
    if (Math.abs(discardDeadline - view.serverNow - 30000) > 4000)
      throw Error("Discard time changed");
    await pages[lord].waitForFunction(
      () => document.querySelector(".sg-request-dock")?.dataset.kind === "wait",
      null,
      { timeout: 40000 },
    );
    view = await read(lord);
    if (
      view.revision !== discardRevision + 1 ||
      view.game.turn === view.you ||
      own(view).handCount !== 5
    )
      throw Error("Discard timeout did not advance next turn");
    const all = await Promise.all(contexts.map((_, i) => read(i)));
    for (const ownView of all)
      if (ownView.game.players.some((p) => p.id !== ownView.you && p.hand !== null))
        throw Error("Hand privacy failed");
    await pages[lord].setViewportSize({ width: 390, height: 844 });
    await pages[lord].reload();
    await pages[lord].locator("body").ariaSnapshot();
    await pages[lord].getByRole("button", { name: /回到上次棋桌/ }).click();
    await pages[lord].locator(".sg-request-dock").waitFor();
    const restored = await read(lord);
    if (
      restored.you !== view.you ||
      JSON.stringify(own(restored).hand) !== JSON.stringify(own(view).hand)
    )
      throw Error("Restore changed own hand");
    const bounds = await pages[lord].evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    if (bounds.width !== bounds.scroll) throw Error("Mobile timer table overflow");
    await pages[lord].screenshot({ path: evidence + "/mobile-restore.png" });
    if (errors.length) throw Error(errors.join(","));
    return {
      code,
      contexts: 5,
      lordIndex: lord,
      selectionFallback: true,
      firstDeadline: started.deadline,
      secondDeadline,
      playDeadline,
      discardDeadline,
      playExpiry: true,
      discardExpiry: true,
      privateHands: true,
      explicitRestore: true,
      bounds,
      timeoutPosts: posts,
      errors,
    };
  } finally {
    for (const context of contexts.slice(1)) await context.close();
  }
};
