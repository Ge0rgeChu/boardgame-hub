async (page, { base, runId, evidence, minutes = 25, level = "hard" }) => {
  const LABEL = { easy: "简单", medium: "中等", hard: "困难" };
  const url = new URL(base);
  const apiPath = url.pathname.replace(/\/$/, "") + "/api/game";
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(url.hostname) || !url.port)
    throw Error("ISLE two-player AI gate is local only");
  const browser = page.context().browser();
  const errors = [],
    shots = [],
    stats = {
      uiRolls: 0,
      uiEnds: 0,
      uiNeutral: 0,
      uiNeutralChoice: 0,
      uiTokens: 0,
      uiReturns: 0,
      apiActions: 0,
      refused: 0,
      reads: 0,
      notModified: 0,
      dicePanels: 0,
      sevens: 0,
      rejectedOffers: 0,
      aiTurns: new Set(),
    };
  const quiet = () => {
    // Keep the automated seats quiet without changing the site's default sound setting.
    localStorage.setItem("isle-sound", "false");
    localStorage.setItem("avalon-sound", "off");
  };
  // One person in two windows of the same seat: a desktop one that is played, and a
  // phone-sized one that only watches. Two readers also double the polls that drive the AI.
  const seats = [];
  for (const options of [
    { viewport: { width: 1366, height: 768 } },
    { viewport: { width: 390, height: 844 }, reducedMotion: "reduce" },
  ]) {
    const context = await browser.newContext(options),
      p = await context.newPage(),
      seat = { context, page: p, view: null, rolls: new Set() };
    await p.addInitScript(quiet);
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
        if (!data.game || (seat.view && data.game.revision < seat.view.revision)) return;
        seat.view = data.game;
        for (const e of seat.view.events) if (e.type === "roll") seat.rolls.add(e.id);
      } catch {}
    });
    seats.push(seat);
  }
  const [host, guest] = seats;
  const shot = async (seat, name) => {
    await seat.page.waitForTimeout(500);
    await seat.page.screenshot({ path: `${evidence}/${name}.png` });
    shots.push(name);
  };
  try {
    // The host creates a two-player room through the real form.
    await host.page.goto(`${base}/?game=isle`);
    await host.page.getByRole("button", { name: "创建房间" }).first().click();
    await host.page.getByPlaceholder("输入昵称").fill(`甲方${runId.slice(0, 3)}`);
    await host.page.locator('input[name="isle-seats"][value="2"]').check();
    if (!(await host.page.locator('input[name="isle-seats"][value="2"]').isChecked()))
      throw Error("The create form does not offer a 2-seat room");
    await host.page.locator("form.ui-form button[type=submit]").click();
    await host.page.locator(".ui-lobby").waitFor();
    const code = host.view.code;
    if ((await host.page.locator(".ui-seat").count()) !== 2)
      throw Error("Lobby should have 2 seats");
    if (!(await host.page.locator(".ui-lobby-head p").innerText()).includes("双人版"))
      throw Error("Lobby does not say it is the two-player game");
    if (!(await host.page.getByRole("button", { name: /开始游戏/ }).isDisabled()))
      throw Error("Start is enabled with one player");
    // The host seats an AI in the open seat through the lobby control.
    if ((await host.page.locator(".seat-bot").count()) !== 1)
      throw Error("Two-player lobby does not offer an AI seat");
    await host.page.locator(".seat-bot select").selectOption(level);
    await host.page.locator(".seat-bot button").click();
    await host.page.waitForFunction(
      () => document.querySelectorAll(".ui-seat:not([data-empty])").length === 2,
    );
    const tags = await host.page
      .locator(".ui-seat:not([data-empty]) .ui-seat-state")
      .allTextContents();
    if (!tags.includes(`AI · ${LABEL[level]}`)) throw Error(`Missing lobby tag: ${tags}`);
    if (await host.page.locator(".seat-bot").count()) throw Error("A full room still offers AI");
    // The second window carries the same seat cookie.
    await guest.context.addCookies(await host.context.cookies());
    await guest.page.goto(`${base}/?game=isle&room=${code}`);
    await guest.page.locator(".ui-lobby").waitFor();
    await shot(host, "lobby-desktop");
    await shot(guest, "lobby-mobile");
    const start = host.page.getByRole("button", { name: /开始游戏/ });
    await start.click();
    for (const s of seats) await s.page.waitForFunction(() => !document.querySelector(".ui-lobby"));
    // First visit: the short rules summary, on both screens.
    for (const s of seats) {
      await s.page.locator(".duo-intro").waitFor();
      if ((await s.page.locator(".duo-intro li").count()) !== 6) throw Error("Rules summary lines");
    }
    await shot(host, "intro-desktop");
    await shot(guest, "intro-mobile");
    await host.page.locator(".duo-intro .primary").click();
    await guest.page.locator(".duo-intro .primary").click();
    for (const s of seats) await s.page.locator(".duo-intro").waitFor({ state: "detached" });
    if (
      (await host.page.evaluate(() => localStorage.getItem("isle-duo-intro"))) !== "1" ||
      (await host.page.locator(".duo-legend > div").count()) !== 2
    )
      throw Error("Rules summary flag or neutral legend missing");

    const post = async (seat, action) => {
      stats.apiActions++;
      const status = await seat.page.evaluate(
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
          const data = await res.json().catch(() => ({}));
          return res.status === 200 ? 200 : `${res.status} ${data.code || ""}`;
        },
        { code, revision: seat.view.revision, action, apiPath },
      );
      if (status !== 200) stats.refused++;
      return status === 200;
    };
    const COST = {
      road: { wood: 1, brick: 1 },
      settlement: { wood: 1, brick: 1, wool: 1, grain: 1 },
      city: { grain: 2, ore: 3 },
      development: { wool: 1, grain: 1, ore: 1 },
    };
    const RES = ["wood", "brick", "wool", "grain", "ore"];
    const afford = (hand, kind) => RES.every((r) => hand[r] >= (COST[kind][r] || 0));
    const pick = (hand, count) => {
      const left = { ...hand },
        out = { wood: 0, brick: 0, wool: 0, grain: 0, ore: 0 };
      for (let i = 0; i < count; i++) {
        const r = RES.filter((x) => left[x] > 0).sort((a, b) => left[b] - left[a])[0];
        left[r]--;
        out[r]++;
      }
      return out;
    };
    // Legal spots for a seat, worked out from what that seat can see.
    const worth = (v, x) => {
      const tiles = x.tiles.map((t) => v.board.tiles[t]).filter((t) => t.number);
      const mine = Object.entries(v.buildings)
        .filter(([, b]) => b.owner === v.self)
        .flatMap(([id]) => v.board.vertices[+id].tiles.map((t) => v.board.tiles[t].resource));
      return (
        tiles.reduce((n, t) => n + 6 - Math.abs(7 - t.number), 0) +
        new Set(tiles.map((t) => t.resource)).size * 2 +
        // Roads come first in this variant, so reach for the lumber and brick not yet covered.
        tiles.filter((t) => ["wood", "brick"].includes(t.resource) && !mine.includes(t.resource))
          .length *
          5
      );
    };
    const settlementSpots = (v, setup) =>
      v.board.vertices
        .filter(
          (x) =>
            !v.buildings[x.id] &&
            x.neighbors.every((n) => !v.buildings[n]) &&
            (setup || x.edges.some((e) => v.roads[e] === v.self)),
        )
        .sort((a, b) => worth(v, b) - worth(v, a))
        .map((x) => x.id);
    const roadSpots = (v) =>
      v.board.edges
        .filter(
          (e) =>
            v.roads[e.id] === undefined &&
            [e.a, e.b].some((x) =>
              v.buildings[x]
                ? v.buildings[x].owner === v.self
                : v.board.vertices[x].edges.some((id) => v.roads[id] === v.self),
            ),
        )
        .map((e) => e.id);
    const pieces = (v, level) =>
      Object.values(v.buildings).filter((b) => b.owner === v.self && b.level === level).length;
    // What the seat whose turn it is does in its action phase; null ends the turn.
    const mainMove = (v) => {
      const hand = v.players[v.self].hand;
      const homes = Object.entries(v.buildings)
        .filter(([, b]) => b.owner === v.self && b.level === 1)
        .map(([id]) => +id);
      if (afford(hand, "city") && homes.length && pieces(v, 2) < 4)
        return { type: "city", at: homes[0] };
      const spots = pieces(v, 1) < 5 ? settlementSpots(v, false) : [];
      if (afford(hand, "settlement") && spots.length) return { type: "settlement", at: spots[0] };
      const roads = Object.values(v.roads).filter((o) => o === v.self).length;
      if (afford(hand, "road") && !spots.length && roads < 15 && roadSpots(v).length) {
        // Head for the nearest corner where a settlement could go.
        const open = (x) =>
          !v.buildings[x] && v.board.vertices[x].neighbors.every((n) => !v.buildings[n]);
        const options = roadSpots(v);
        const good = options.find((id) => [v.board.edges[id].a, v.board.edges[id].b].some(open));
        return { type: "road", at: good ?? options[v.turn % options.length] };
      }
      // Expand first: a settlement when a corner is ready, otherwise a road toward one.
      const goal = spots.length
        ? "settlement"
        : pieces(v, 1) + pieces(v, 2) < 4 && roads < 12
          ? "road"
          : "city";
      const rate = (r) =>
        v.board.ports.reduce((best, port) => {
          const e = v.board.edges[port.edge];
          return [e.a, e.b].some((x) => v.buildings[x]?.owner === v.self)
            ? Math.min(best, port.resource === r ? 2 : port.resource === "any" ? 3 : 4)
            : best;
        }, 4);
      for (const need of RES) {
        if (hand[need] >= (COST[goal][need] || 0) || v.bank[need] < 1) continue;
        const spare = RES.find((r) => r !== need && hand[r] - (COST[goal][r] || 0) >= rate(r));
        if (spare) return { type: "bank", give: { [spare]: rate(spare) }, want: { [need]: 1 } };
      }
      // Spare cards go into development cards only with a full hand, so 7s cost less.
      const total = RES.reduce((n, r) => n + hand[r], 0);
      if (afford(hand, "development") && v.deckCount && total > 6) return { type: "development" };
      return null;
    };
    const deadline = Date.now() + minutes * 60_000;
    const seen = { roll2: false, neutral: false, forced: false, aiTurn: false },
      fallbacks = [];
    const spent = { turn: -1 };
    let lastRevision = -1,
      idle = 0,
      maxTurn = 0,
      quick = false;
    while (host.view.phase !== "finished" || guest.view.phase !== "finished") {
      if (Date.now() > deadline) break;
      const view = host.view.revision >= guest.view.revision ? host.view : guest.view;
      if (view.phase === "finished") {
        await host.page.waitForTimeout(400);
        continue;
      }
      maxTurn = Math.max(maxTurn, view.turn);
      // The first turns run with full dice animation on the desktop seat; after that both
      // seats ask for reduced motion so a whole game fits in the time allowed.
      if (view.turn > 8 && !quick) {
        quick = true;
        await host.page.emulateMedia({ reducedMotion: "reduce" });
      }
      for (const s of seats)
        stats.dicePanels = Math.max(
          stats.dicePanels,
          await s.page.locator(".dice-theater").count(),
        );
      if (view.revision === lastRevision) idle++;
      else idle = 0;
      lastRevision = view.revision;
      if (idle % 5) {
        await host.page.waitForTimeout(300);
        continue;
      }
      const me = host.view.self;
      if (view.phase === "discard") {
        const owed = host.view.pendingDiscards[me];
        if (owed && host.view.revision === view.revision)
          await post(host, { type: "discard", cards: pick(host.view.players[me].hand, owed) });
        await host.page.waitForTimeout(300);
        continue;
      }
      // The hard AI may propose a trade; this person always declines.
      const offer =
        view.phase === "main" &&
        host.view.revision === view.revision &&
        host.view.offers.find(
          (o) => o.from !== me && (o.to === null || o.to === me) && !o.rejected?.includes(me),
        );
      if (offer) {
        if (await post(host, { type: "reject", offerId: offer.id })) stats.rejectedOffers++;
        await host.page.waitForTimeout(300);
        continue;
      }
      if (view.current !== me) {
        // The AI's turn: nothing to do but keep both windows open, which is what moves it.
        stats.aiTurns.add(view.turn);
        if (!seen.aiTurn && view.duo.rolls === 1) {
          seen.aiTurn = true;
          await shot(host, "ai-turn");
        }
        await host.page.waitForTimeout(400);
        continue;
      }
      const seat = host,
        v = seat.view,
        p = seat.page,
        duo = v.duo;
      if (v.revision !== view.revision) {
        await p.waitForTimeout(300);
        continue;
      }
      if (v.phase === "setup-settlement")
        await post(seat, { type: "settlement", at: settlementSpots(v, true)[0] });
      else if (v.phase === "setup-road")
        await post(seat, {
          type: "road",
          at: v.board.vertices[v.setupVertex].edges.find((e) => v.roads[e] === undefined),
        });
      else if (v.phase === "roll") {
        // The roll button names which of the two rolls it is.
        const button = p.getByRole("button", { name: `掷第 ${duo.rolls + 1} 次骰子`, exact: true });
        if (duo.rolls === 1 && !seen.roll2) {
          await button.waitFor({ timeout: 15_000 }).catch(() => {});
          seen.roll2 = true;
          await shot(seat, "second-roll");
        }
        const before = seat.rolls.size;
        try {
          await button.click({ timeout: 15_000 });
          stats.uiRolls++;
          for (let i = 0; i < 40 && seat.rolls.size === before; i++) await p.waitForTimeout(150);
          const dice = seat.view.duo.dice.at(-1);
          if (dice && dice[0] + dice[1] === 7) stats.sevens++;
        } catch {
          await post(seat, { type: "roll" });
        }
      } else if (v.phase === "robber")
        await post(seat, {
          type: "robber",
          at: v.board.tiles.find((t) => t.id !== v.robber && t.resource !== "desert").id,
        });
      else if (v.phase === "steal") await post(seat, { type: "steal", victim: v.victims[0] });
      else if (v.phase === "free-roads") {
        const options = roadSpots(v);
        await post(seat, { type: "road", at: options[v.turn % options.length] });
      } else if (v.phase === "neutral-build") {
        // The new one-step interaction: click a highlighted spot on the island.
        const kind = duo.pending.kind,
          spot = p.locator(kind === "road" ? ".legal-road" : ".legal-vertex");
        try {
          await spot.first().waitFor({ timeout: 15_000 });
          if (!seen.neutral) {
            seen.neutral = true;
            await shot(seat, "neutral-build");
          }
          const n = await spot.count();
          // A normal click, as a person's: Playwright refuses it if anything covers the spot.
          await spot.nth((v.turn + v.revision + idle) % n).click({ timeout: 5_000 });
          const choice = p.locator(".duo-neutral-choice button[data-kind=secondary]").first();
          if (await choice.isVisible().catch(() => false)) {
            await choice.click();
            stats.uiNeutralChoice++;
          }
          stats.uiNeutral++;
        } catch (error) {
          // Fall back to the API so a missed click cannot stall the game, and say why.
          fallbacks.push({
            turn: v.turn,
            seat: v.self,
            spots: await spot.count(),
            dice: await p.locator(".dice-theater").count(),
            notice: await p.locator(".table-event-notice").count(),
            why: String(error.message).split("\n").slice(0, 3).join(" | ").slice(0, 240),
          });
          const own = (e) =>
            [e.a, e.b].some((x) =>
              v.buildings[x]
                ? v.buildings[x].owner >= 2
                : v.board.vertices[x].edges.some((id) => v.roads[id] >= 2),
            );
          for (const e of v.board.edges.filter((e) => v.roads[e.id] === undefined && own(e)))
            if (await post(seat, { type: "neutral-build", at: e.id, neutral: 2 })) break;
            else if (await post(seat, { type: "neutral-build", at: e.id, neutral: 3 })) break;
        }
      } else if (v.phase === "forced-return") {
        // The return dialog: pick two cards with the counters, then confirm.
        try {
          const panel = p.locator(".isle-discard-panel");
          await panel.waitFor({ timeout: 15_000 });
          if (!seen.forced) {
            seen.forced = true;
            await shot(seat, "forced-return");
          }
          for (let i = 0; i < 2; i++)
            await panel.locator(".counter button:last-child:not([disabled])").first().click();
          await panel.locator("button.primary").click({ timeout: 5_000 });
          stats.uiReturns++;
        } catch {
          await post(seat, { type: "duo-return", cards: pick(v.players[v.self].hand, 2) });
        }
      } else if (v.phase === "main") {
        // Once in a while, use a trade-token action through its button.
        const token = p.locator(".duo-action:not([disabled])");
        if (spent.turn !== v.turn && v.turn % 3 === 0 && (await token.count())) {
          spent.turn = v.turn;
          await token
            .first()
            .click({ timeout: 5_000 })
            .then(
              () => stats.uiTokens++,
              () => {},
            );
        } else if (
          !v.devPlayed &&
          v.players[v.self].dev.some((c) => c.kind === "knight" && c.bought < v.turn)
        ) {
          const card = v.players[v.self].dev.find((c) => c.kind === "knight" && c.bought < v.turn);
          await post(seat, { type: "play-dev", cardId: card.id });
        } else {
          const move = mainMove(v);
          if (move && (await post(seat, move))) {
            /* keep building */
          } else {
            const end = p.getByRole("button", { name: "结束回合", exact: true });
            try {
              await end.click({ timeout: 15_000 });
              stats.uiEnds++;
            } catch {
              await post(seat, { type: "end" });
            }
          }
        }
      }
      await p.waitForTimeout(300);
    }
    const finished = host.view.phase === "finished";
    if (finished) {
      for (const s of seats) await s.page.locator("#isle-game-result").waitFor({ timeout: 15_000 });
      await shot(host, "result-desktop");
      await shot(guest, "result-mobile");
    } else {
      await shot(host, "timeout-desktop");
      await shot(guest, "timeout-mobile");
    }
    const overflow = [];
    for (const s of seats)
      overflow.push(
        await s.page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      );
    const view = host.view,
      botTags = await host.page.locator(".bot-tag").count();
    if (!botTags) throw Error("The AI seat is not labelled on the table");
    // With an AI at the table the finished game still hides the AI's cards.
    const ai = view.players[1 - view.self];
    if (finished && (ai.hand !== null || ai.dev !== null)) throw Error("The AI's cards are shown");
    stats.aiTurns = stats.aiTurns.size;
    return {
      level,
      finished,
      botTags,
      turns: maxTurn,
      points: view.players.map((x) => x.points),
      winner: view.winner,
      tokens: view.duo?.tokens,
      neutrals: view.duo?.neutrals,
      longest: view.longest,
      rollEvents: [host.rolls.size, guest.rolls.size],
      neutralFallbacks: fallbacks,
      stats,
      overflow,
      errors,
      shots,
    };
  } finally {
    for (const s of seats) await s.context.close();
  }
};
