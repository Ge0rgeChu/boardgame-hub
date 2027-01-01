async (page, config) => {
  const { base, runId, evidence } = config;
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw Error("Local mode gate only");
  const browser = page.context().browser(),
    results = [],
    errors = [];
  const check = (condition, message) => {
    if (!condition) throw Error(message);
  };
  for (const [mode, count] of [
    ["identity", 4],
    ["identity", 10],
    ["duel", 2],
    ["landlord", 3],
    ["two-v-two", 4],
    ["three-v-three", 6],
  ]) {
    const contexts = [],
      pages = [];
    try {
      for (let i = 0; i < count; i++) {
        const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
        const p = await context.newPage();
        p.on("pageerror", (e) => errors.push(e.message));
        contexts.push(context);
        pages.push(p);
      }
      const post = async (i, body) => {
        const response = await contexts[i].request.post(base + "/api/sanguosha", {
          headers: { Origin: base },
          data: body,
        });
        const result = await response.json();
        check(response.ok(), result.error || "API failed");
        return result.room;
      };
      await pages[0].goto(base + "/sanguosha");
      await pages[0].getByRole("button", { name: "创建房间", exact: true }).click();
      await pages[0].getByLabel("玩法", { exact: true }).selectOption(mode);
      if (mode === "identity")
        await pages[0].getByLabel("人数", { exact: true }).selectOption(String(count));
      await pages[0].getByPlaceholder("朋友们怎么称呼你").fill(`M-${runId}-0`);
      const created = pages[0].waitForResponse(
        (r) => r.url().endsWith("/api/sanguosha") && r.request().method() === "POST",
      );
      await pages[0].getByRole("button", { name: `创建${count}人房间`, exact: true }).click();
      const initial = (await (await created).json()).room,
        code = initial.code;
      check(initial.mode === mode && initial.playerCount === count, "Wrong created mode");
      const read = async (i) => {
        const response = await contexts[i].request.get(base + "/api/sanguosha?code=" + code);
        check(response.ok(), "Read failed");
        return (await response.json()).room;
      };
      const act = async (i, action) => {
        const r = await read(i);
        return post(i, {
          operation: "action",
          code,
          revision: r.revision,
          requestId: crypto.randomUUID(),
          action,
        });
      };
      const clickAction = async (i, button) => {
        await button.waitFor({ state: "visible" });
        const current = await read(i);
        await pages[i].waitForFunction(
          (revision) =>
            Number(document.querySelector("main[data-room-revision]")?.dataset.roomRevision) ===
            revision,
          current.revision,
        );
        const response = pages[i].waitForResponse(
          (r) => r.url().endsWith("/api/sanguosha") && r.request().method() === "POST",
        );
        await button.click();
        const r = await response,
          result = await r.json();
        check(
          r.ok(),
          `${mode}/${count} ${r.request().postDataJSON()?.action?.type}: ${result.error || "UI action failed"}`,
        );
        return result.room;
      };
      for (let i = 1; i < count; i++) {
        await post(i, { operation: "join", code, name: `M-${runId}-${i}` });
        await pages[i].goto(base + "/sanguosha");
        await pages[i].evaluate((code) => localStorage.setItem("sgs-room", code), code);
        await pages[i].reload();
        await pages[i].getByRole("button", { name: new RegExp("回到上次棋桌") }).click();
      }
      for (let i = 1; i < count; i++) await act(i, { type: "ready", ready: true });
      await pages[0].waitForFunction((count) => {
        const seats = [...document.querySelectorAll(".ui-seat:not([data-empty])")];
        return (
          seats.length === count &&
          seats
            .filter((s) => !s.querySelector(".ui-seat-name small")?.textContent.includes("你"))
            .every((s) => s.textContent.includes("已准备"))
        );
      }, count);
      await clickAction(0, pages[0].locator("[data-lobby=ready]"));
      await clickAction(0, pages[0].getByRole("button", { name: "开始选将", exact: true }));
      const views = await Promise.all(contexts.map((_, i) => read(i))),
        byId = new Map(views.map((v, i) => [v.you, i]));
      let selections = 0;
      while ((await read(0)).phase === "selecting") {
        check(selections++ < 40, "Selection stalled");
        const all = await Promise.all(contexts.map((_, i) => read(i))),
          s = all[0].selection;
        if (s?.stage === "draft") {
          const i = byId.get(s.actor),
            v = all[i],
            index = v.selection.pool.findIndex((e) => !e.owner);
          const p = pages[i];
          await p.getByRole("heading", { name: "轮流选将" }).waitFor();
          const button = p.locator(".sg-draft-pool button").nth(index);
          await clickAction(i, button);
          const after = await read(i);
          check(after.revision === v.revision + 1, "Draft revision");
        } else if (s?.stage === "bid") {
          const i = byId.get(s.actor);
          await clickAction(i, pages[i].getByRole("button", { name: "叫3分", exact: true }));
        } else if (s?.stage === "lineup") {
          const i = all.findIndex((v) => v.offers.length >= 3);
          check(i >= 0, "No lineup owner");
          const p = pages[i];
          await p.locator(".sg-mode-selection .sg-generals button").first().waitFor();
          const buttons = p.locator(".sg-mode-selection .sg-generals button");
          await buttons.nth(0).click();
          await buttons.nth(1).click();
          await buttons.nth(2).click();
          const before = (await read(i)).revision;
          await clickAction(i, p.getByRole("button", { name: "确认三将顺序", exact: true }));
          await p.waitForFunction(
            () => document.querySelector(".sg-mode-selection .sg-generals") === null,
          );
          check((await read(i)).revision === before + 1, "Lineup revision");
        } else if (s?.stage === "first") {
          const i = byId.get(s.actor),
            v = all[i];
          check(
            v.game.players.every((p) => p.general),
            "Three-v-three must reveal all before first choice",
          );
          check(
            v.game.players.find((p) => p.id === v.you).hand.length === 4,
            "First chooser has four initial cards",
          );
          await pages[i].getByRole("region", { name: "选择先手前的初始手牌" }).waitFor();
          await clickAction(i, pages[i].getByRole("button", { name: "暖色方先行动", exact: true }));
        } else {
          const i = all.findIndex((v) => v.offers.length > 0);
          check(i >= 0, "No candidate owner");
          await clickAction(i, pages[i].locator(".sg-mode-selection .sg-generals button").first());
        }
        // Wait for the acknowledged server state before choosing the next participant.
        await pages[0].waitForTimeout(100);
      }
      const active = await read(0);
      for (let i = 0; i < count; i++) {
        const v = await read(i);
        check(
          v.game.players.every((p) => p.id === v.you || p.hand === null),
          "Opponent hand leak",
        );
        await pages[i].locator(".sg-card-table").waitFor();
      }
      let handoff = false;
      if (mode === "two-v-two") {
        const own = await read(0),
          expected = Object.values(own.game.teamHand).reduce((n, hand) => n + hand.length, 0);
        await pages[0].getByRole("button", { name: "查看队友手牌", exact: true }).click();
        await pages[0]
          .getByRole("dialog")
          .getByRole("heading", { name: "队友手牌", exact: true })
          .waitFor();
        check(
          (await pages[0].locator(".sg-team-hand .sg-online-card").count()) === expected,
          "Teammate hand panel",
        );
        await pages[0].keyboard.press("Escape");
        await pages[0].getByRole("dialog").waitFor({ state: "hidden" });
      }
      if (mode === "three-v-three") {
        for (let step = 0; step < 20; step++) {
          const state = await read(0),
            q = state.game.pending,
            actor = q?.actor ?? state.game.turn,
            i = byId.get(actor),
            g = (await read(i)).game;
          if (q?.kind === "teamTurn") {
            const p = pages[i];
            const panel = p.locator('[aria-label="主帅选择行动角色"]');
            await panel
              .getByRole("button", {
                name: state.players.find((s) => s.id === q.choices[0]).name,
                exact: true,
              })
              .click();
            await clickAction(i, panel.getByRole("button", { name: "确认行动角色", exact: true }));
            handoff = true;
            break;
          }
          await act(i, {
            type: "game",
            action: q
              ? { type: "pass" }
              : g.phase === "discard"
                ? {
                    type: "discard",
                    cards: g.players
                      .find((p) => p.id === actor)
                      .hand.slice(
                        0,
                        Math.max(
                          0,
                          g.players.find((p) => p.id === actor).handCount -
                            g.players.find((p) => p.id === actor).hp,
                        ),
                      )
                      .map((c) => c.id),
                  }
                : { type: "end" },
          });
        }
        check(handoff, "No real team handoff");
      }
      const dims = [];
      for (const [width, height] of [
        [1366, 768],
        [390, 844],
      ]) {
        await pages[0].setViewportSize({ width, height });
        const bounds = await pages[0].evaluate(() => ({
          width: innerWidth,
          page: document.documentElement.scrollWidth,
          seats: document.querySelectorAll(".sg-opponents .sg-player-card").length,
        }));
        check(bounds.page <= bounds.width + 1, "Page overflow");
        check(bounds.seats === count - 1, "Missing seats");
        dims.push(bounds);
        await pages[0].screenshot({
          path: evidence + `/${mode}-${count}-${width}.png`,
          fullPage: true,
        });
      }
      // The address keeps the room code, so a reload goes straight back to the seat.
      await pages[0].reload();
      await pages[0].locator(".sg-card-table").waitFor();
      check((await read(0)).you === views[0].you, "Restore changed seat");
      results.push({ mode, count, code, selections, handoff, dims, restore: true });
    } finally {
      for (const context of contexts) await context.close();
    }
  }
  check(!errors.length, errors.join("\n"));
  return { results, errors };
};
