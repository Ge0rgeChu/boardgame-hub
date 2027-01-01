async (page, { base, runId, evidence, levels = ["easy", "medium", "hard"], minutes = 30 }) => {
  const url = new URL(base);
  const apiPath = url.pathname.replace(/\/$/, "") + "/api/game";
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(url.hostname) || !url.port)
    throw Error("ISLE AI gate is local only");
  const LABEL = { easy: "简单", medium: "中等", hard: "困难" };
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const errors = [],
    shots = [],
    stats = {
      uiRolls: 0,
      uiEnds: 0,
      apiActions: 0,
      rejectedOffers: 0,
      reads: 0,
      notModified: 0,
      dicePanels: 0,
    };
  let view = null;
  const rolls = new Set(),
    builds = new Set();
  const quiet = () => {
    // Keep the automated seat quiet without changing the site's default sound setting.
    localStorage.setItem("isle-sound", "false");
    localStorage.setItem("avalon-sound", "off");
  };
  const watch = (p) => {
    p.on("pageerror", (error) => errors.push(error.message));
    p.on("response", async (res) => {
      if (new URL(res.url()).pathname !== apiPath) return;
      if (res.request().method() === "GET") {
        stats.reads++;
        if (res.status() === 204) stats.notModified++;
      }
      if (res.status() !== 200) return;
      try {
        const data = await res.json();
        if (!data.game || (view && data.game.revision < view.revision)) return;
        view = data.game;
        for (const e of view.events) {
          if (e.type === "roll") rolls.add(e.id);
          if (e.type === "build") builds.add(e.id);
        }
      } catch {}
    });
  };
  const shot = async (p, name, mobile = false) => {
    if (mobile) await p.setViewportSize({ width: 390, height: 844 });
    // Let a dice roll finish so the table itself is in the picture.
    await p
      .locator(".dice-theater-tray")
      .waitFor({ state: "detached", timeout: 12_000 })
      .catch(() => {});
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${evidence}/${name}.png`, fullPage: mobile });
    if (mobile) await p.setViewportSize({ width: 1366, height: 768 });
    shots.push(name);
  };
  const table = await context.newPage();
  await table.addInitScript(quiet);
  watch(table);
  try {
    await table.goto(`${base}/?game=isle`);
    await table.getByRole("button", { name: "创建房间" }).first().click();
    await table.getByPlaceholder("输入昵称").fill(`真人${runId.slice(0, 4)}`);
    await table.locator("form.ui-form button[type=submit]").click();
    await table.locator(".ui-lobby").waitFor();
    const seated = () => table.locator(".ui-seat:not([data-empty])").count();
    // The host fills every open seat through the real lobby controls.
    for (const [i, level] of levels.entries()) {
      await table.locator(".seat-bot select").first().selectOption(level);
      await table.locator(".seat-bot button").first().click();
      await table.waitForFunction(
        (n) => document.querySelectorAll(".ui-seat:not([data-empty])").length === n,
        i + 2,
      );
    }
    const tags = await table.locator(".ui-seat:not([data-empty]) .ui-seat-state").allTextContents();
    for (const level of levels)
      if (!tags.includes(`AI · ${LABEL[level]}`))
        throw Error(`Missing lobby tag for ${level}: ${tags}`);
    if (await table.locator(".seat-bot").count()) throw Error("A full table still offers Add AI");
    await shot(table, "lobby-desktop");
    await shot(table, "lobby-mobile", true);
    // Remove one AI before the start and seat another in its place.
    await table.getByRole("button", { name: "移除 AI 1" }).click();
    await table.waitForFunction(
      (n) => document.querySelectorAll(".ui-seat:not([data-empty])").length === n,
      levels.length,
    );
    if ((await table.locator(".seat-bot").count()) !== 1)
      throw Error("The freed seat has no Add AI control");
    await table.locator(".seat-bot select").first().selectOption(levels[0]);
    await table.locator(".seat-bot button").first().click();
    await table.waitForFunction(
      (n) => document.querySelectorAll(".ui-seat:not([data-empty])").length === n,
      levels.length + 1,
    );
    if ((await seated()) !== levels.length + 1) throw Error("Seat count after re-adding an AI");
    const code = view.code;
    // A second window in the same seat doubles the readers that can trigger an AI move.
    // It gets its own context (same seat cookie) so neither page is a throttled background tab.
    const second = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await second.addCookies(await context.cookies());
    const mirror = await second.newPage();
    await mirror.addInitScript(quiet);
    watch(mirror);
    await mirror.goto(`${base}/?game=isle&room=${code}`);
    await mirror.locator(".ui-lobby").waitFor();
    await table.bringToFront();
    await table.getByRole("button", { name: /开始游戏/ }).click();
    await table.waitForFunction(() => !document.querySelector(".ui-lobby"));

    const post = async (action) => {
      stats.apiActions++;
      return table.evaluate(
        async ({ code, revision, action, apiPath }) => {
          const res = await fetch(apiPath, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              operation: "action",
              code,
              revision,
              requestId: crypto.randomUUID(),
              action,
            }),
          });
          return res.status;
        },
        { code, revision: view.revision, action, apiPath },
      );
    };
    const click = async (name, counter) => {
      const button = table.getByRole("button", { name, exact: true }).first();
      try {
        await button.click({ timeout: 2500 });
        stats[counter]++;
        return true;
      } catch {
        return false;
      }
    };
    const openCorner = (v) => !view.buildings[v.id] && v.neighbors.every((n) => !view.buildings[n]);
    const deadline = Date.now() + minutes * 60_000;
    let midShot = false,
      lastRevision = -1,
      idle = 0,
      maxTurn = 0;
    while (view.phase !== "finished") {
      if (Date.now() > deadline)
        throw Error(`No winner after ${minutes} minutes (turn ${view.turn})`);
      maxTurn = Math.max(maxTurn, view.turn);
      // One dice panel at most: a second one is a stale panel left behind by an earlier roll.
      stats.dicePanels = Math.max(stats.dicePanels, await table.locator(".dice-theater").count());
      // Before this seat rolls, the previous player's dice have settled and the table is clear.
      if (!midShot && view.turn >= 8 && view.phase === "roll" && view.current === view.self) {
        midShot = true;
        await shot(table, "table-desktop");
        await shot(table, "table-mobile", true);
      }
      const me = view.self;
      if (view.revision === lastRevision) idle++;
      else idle = 0;
      lastRevision = view.revision;
      // After a refused click or write, wait for the page to catch up before trying again.
      if (idle % 6) {
        await table.waitForTimeout(350);
        continue;
      }
      if (view.phase === "discard" && view.pendingDiscards[me]) {
        const cards = { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
        let owed = view.pendingDiscards[me];
        for (const r of Object.keys(cards))
          while (owed && cards[r] < view.players[me].hand[r]) {
            cards[r]++;
            owed--;
          }
        await post({ type: "discard", cards });
      } else if (
        view.phase === "main" &&
        view.offers.some(
          (o) =>
            o.from !== me &&
            (o.to === null || o.to === me) &&
            o.from === view.current &&
            !o.rejected?.includes(me),
        )
      ) {
        // An AI proposed a trade to this seat: decline it like a person would.
        const offer = view.offers.find(
          (o) => o.from !== me && (o.to === null || o.to === me) && !o.rejected?.includes(me),
        );
        if ((await post({ type: "reject", offerId: offer.id })) === 200) stats.rejectedOffers++;
      } else if (view.current === me) {
        if (view.phase === "setup-settlement")
          await post({ type: "settlement", at: view.board.vertices.find(openCorner).id });
        else if (view.phase === "setup-road")
          await post({
            type: "road",
            at: view.board.vertices[view.setupVertex].edges.find(
              (e) => view.roads[e] === undefined,
            ),
          });
        else if (view.phase === "roll")
          (await click("掷骰子", "uiRolls")) || (await post({ type: "roll" }));
        else if (view.phase === "robber")
          await post({ type: "robber", at: view.board.tiles.find((t) => t.id !== view.robber).id });
        else if (view.phase === "steal") await post({ type: "steal", victim: view.victims[0] });
        else if (view.phase === "main")
          (await click("结束回合", "uiEnds")) || (await post({ type: "end" }));
      }
      await table.waitForTimeout(350);
    }
    await table.getByLabel("本局得分复盘").waitFor({ timeout: 20_000 });
    await shot(table, "result-desktop");
    const winner = view.players[view.winner];
    // Every turn rolls at most once, however many readers were polling.
    if (rolls.size > maxTurn + 1) throw Error(`${rolls.size} rolls in ${maxTurn} turns`);
    if (stats.dicePanels > 1) throw Error(`${stats.dicePanels} dice panels were on screen at once`);
    const resultTags = await table.locator(".isle-score-grid .bot-tag").allTextContents();
    if (resultTags.length !== levels.length) throw Error(`Result tags: ${resultTags}`);
    await table.getByRole("button", { name: "再来一局" }).click();
    await table.locator(".ui-lobby").waitFor();
    const again = await table
      .locator(".ui-seat:not([data-empty]) .ui-seat-state")
      .allTextContents();
    for (const level of levels)
      if (!again.includes(`AI · ${LABEL[level]}`)) throw Error(`Rematch lost ${level}: ${again}`);
    await shot(table, "rematch-lobby");
    if (errors.length) throw Error(`Page errors: ${errors.join(" | ")}`);
    return {
      code,
      levels,
      turns: view.previousResult?.turns ?? maxTurn,
      winner: winner.name,
      winnerLevel: winner.bot ?? "person",
      points: view.previousResult?.players.map((p) => `${p.name}:${p.total}`),
      rollEvents: rolls.size,
      buildEvents: builds.size,
      ...stats,
      shots,
      errors,
    };
  } finally {
    for (const c of browser.contexts()) if (c !== page.context()) await c.close();
  }
};
