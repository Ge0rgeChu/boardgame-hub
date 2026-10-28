async (page, config) => {
  const { base, code, seats, evidence } = config;
  const browser = page.context().browser();
  const contexts = [];
  const pages = [];
  const errors = [];
  const readContext = async (context) => {
    const response = await context.request.get(base + "/api/sanguosha?code=" + code);
    if (!response.ok()) throw Error("Owned test room read failed");
    return (await response.json()).room;
  };
  for (const seat of seats) {
    let owned;
    for (const context of browser.contexts()) {
      const view = await readContext(context);
      if (view.you === seat.id) {
        owned = context;
        break;
      }
    }
    if (!owned) throw Error("Isolated seat context missing");
    contexts.push(owned);
    const ownPage = owned.pages()[0] || (await owned.newPage());
    ownPage.on("pageerror", (error) => errors.push(error.message));
    pages.push(ownPage);
    await ownPage.setViewportSize({ width: 1366, height: 768 });
    await ownPage.emulateMedia({ reducedMotion: "no-preference" });
    await ownPage.goto(base + "/sanguosha?room=" + code);
    await ownPage.locator("body").ariaSnapshot();
    await ownPage.getByRole("textbox", { name: "你的昵称", exact: true }).fill(seat.name);
    await ownPage.getByRole("button", { name: "加入房间", exact: true }).click();
    await ownPage.locator(".sg-request-dock").waitFor();
  }
  const read = (index = 0) => readContext(contexts[index]);
  const revision = async (ownPage, expected) =>
    ownPage.waitForFunction(
      (value) =>
        document.querySelector(".sg-play-surface")?.getAttribute("data-revision") === String(value),
      expected,
    );
  const settle = async (ownPage) =>
    ownPage.waitForFunction(
      () => {
        const layer = document.querySelector("[data-presentation-state]");
        return (
          (!layer || layer.getAttribute("data-presentation-state") === "idle") &&
          !document.querySelector('[data-card-flight="true"]')
        );
      },
      null,
      { timeout: 15_000 },
    );
  const motionCount = (ownPage) => ownPage.evaluate(() => window.__sgGateMotion.length);
  const syncAll = async (expected) => {
    for (const ownPage of pages) {
      await revision(ownPage, expected);
      await settle(ownPage);
    }
  };
  const posts = new Map(pages.map((ownPage) => [ownPage, 0]));
  for (const ownPage of pages)
    ownPage.on("request", (request) => {
      if (request.method() === "POST" && request.url() === base + "/api/sanguosha")
        posts.set(ownPage, posts.get(ownPage) + 1);
    });
  const actor = pages[0];
  await syncAll((await read()).revision);
  for (const ownPage of pages)
    if (await motionCount(ownPage)) throw Error("Initial table replayed historical motion");

  const selectCard = async (index, name) => {
    await pages[index].bringToFront();
    const room = await read(index);
    const card = room.game.players
      .find((player) => player.id === room.you)
      .hand.find((card) => card.name === name);
    if (!card) throw Error("Deterministic test card missing: " + name);
    await pages[index].locator(`[data-hand-card="${card.id}"]`).click();
    return { room, card };
  };
  const confirm = async (index, before) => {
    const ownPage = pages[index],
      requests = posts.get(ownPage);
    await ownPage.locator("[data-confirm-action]").click();
    await revision(ownPage, before.revision + 1);
    const result = await read(index);
    if (result.revision !== before.revision + 1 || posts.get(ownPage) !== requests + 1)
      throw Error("Confirmation was not exactly one real POST/revision");
    return result;
  };
  const useEquipment = async (name) => {
    const selected = await selectCard(0, name);
    const after = await confirm(0, selected.room);
    if (
      after.game.players.find((player) => player.id === after.you).equipment.weapon?.id !==
      selected.card.id
    )
      throw Error("Equipment not installed by real engine");
    return after;
  };

  // Cancel remains local even when the card can be played without a target.
  const cancel = await selectCard(0, "crossbow");
  await actor.getByRole("button", { name: "取消选择", exact: true }).click();
  if ((await read()).revision !== cancel.room.revision || posts.get(actor) !== 0)
    throw Error("Local cancel submitted a request");
  const equipped = await useEquipment("crossbow");
  await syncAll(equipped.revision);
  if (!(await motionCount(actor))) {
    const diagnostic = await actor.evaluate(() => ({
      visibility: document.visibilityState,
      summarySequence: document
        .querySelector("[data-public-action-sequence]")
        ?.getAttribute("data-public-action-sequence"),
      layerSequence: document
        .querySelector("[data-presentation-state]")
        ?.getAttribute("data-presentation-sequence"),
      recorderInstalled: Element.prototype.animate.toString().includes("__sgGateMotion"),
      motion: window.__sgGateMotion,
    }));
    throw Error(
      "Acknowledged equipment produced no card flight: " +
        JSON.stringify({ diagnostic, presentation: equipped.game.presentation }),
    );
  }
  if (
    !(await actor.evaluate(() => window.__sgGateMotion.every((motion) => motion.inputPassThrough)))
  )
    throw Error("A live flight intercepted the action control's hit target");

  // Same authoritative projection delivered as HTTP 200 must not replay motion.
  const beforeDuplicate = await motionCount(actor);
  await contexts[0].route("**/api/sanguosha?*", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const response = await route.fetch({ url: base + "/api/sanguosha?code=" + code });
    await route.fulfill({ response });
  });
  for (let i = 0; i < 2; i++)
    await actor.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        response.url().includes("/api/sanguosha?") &&
        response.status() === 200,
    );
  await settle(actor);
  await contexts[0].unroute("**/api/sanguosha?*");
  if ((await motionCount(actor)) !== beforeDuplicate)
    throw Error("Repeated same revision replayed motion");

  const slash = await selectCard(0, "slash");
  await actor.locator(`[data-seat-id="${seats[1].id}"] .sg-seat-select`).click();
  const attacked = await confirm(0, slash.room);
  if (attacked.game.pending?.kind !== "respond" || attacked.game.pending.actor !== seats[1].id)
    throw Error("Slash did not request the intended isolated player's response");
  await syncAll(attacked.revision);
  const beforeJink = await motionCount(pages[1]);
  const jink = await selectCard(1, "jink");
  const defended = await confirm(1, jink.room);
  if (defended.game.pending) throw Error("Real Jink did not finish the response");
  await syncAll(defended.revision);
  if ((await motionCount(pages[1])) <= beforeJink)
    throw Error("Acknowledged Jink produced no response flight");
  if (defended.game.players.find((player) => player.id === seats[1].id).hp !== 4)
    throw Error("Jink response did not preserve target HP");

  // Reload creates a fresh baseline; addInitScript resets the recorder on each document.
  await actor.reload();
  await actor.getByRole("button", { name: /回到上次棋桌/ }).click();
  await revision(actor, defended.revision);
  await settle(actor);
  if (await motionCount(actor)) throw Error("Explicit restore replayed old flight");

  // Reduced motion must preserve the same real action and authoritative result.
  await actor.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await useEquipment("qinggang_sword");
  await syncAll(reduced.revision);
  if (await motionCount(actor)) throw Error("Reduced motion still played a flight");
  await actor.emulateMedia({ reducedMotion: "no-preference" });
  await settle(actor);
  if (await motionCount(actor)) throw Error("Turning motion back on replayed history");

  // The player's speed preference must change actual native motion, not the rules.
  await actor.getByRole("combobox", { name: "动画速度", exact: true }).selectOption("fast");
  const fast = await useEquipment("blade");
  await syncAll(fast.revision);
  const fastDuration = await actor.evaluate(() => window.__sgGateMotion.at(-1)?.duration);
  if (!(fastDuration > 0 && fastDuration <= 500))
    throw Error("Fast setting did not shorten real motion");
  await actor.getByRole("combobox", { name: "动画速度", exact: true }).selectOption("off");
  const beforeOff = await motionCount(actor);
  const off = await useEquipment("halberd");
  await syncAll(off.revision);
  if ((await motionCount(actor)) !== beforeOff) throw Error("Motion off still played a flight");
  if (!(await actor.locator("[data-public-action-sequence]").innerText()).includes("方天画戟"))
    throw Error("Motion off lost the public action description");
  await actor.reload();
  await actor.getByRole("button", { name: /回到上次棋桌/ }).click();
  await revision(actor, off.revision);
  if ((await actor.getByRole("combobox", { name: "动画速度", exact: true }).inputValue()) !== "off")
    throw Error("Motion preference did not survive explicit restore");
  await actor.getByRole("combobox", { name: "动画速度", exact: true }).selectOption("normal");

  // A real disconnected observer must catch up without replaying missed public motion.
  const observer = pages[4],
    beforeOffline = await motionCount(observer);
  await observer.bringToFront();
  await contexts[4].setOffline(true);
  await observer.getByText("连接中断，正在重连；请等待同步后继续。", { exact: true }).waitFor();
  const whileOffline = await useEquipment("spear");
  await settle(actor);
  await contexts[4].setOffline(false);
  await revision(observer, whileOffline.revision);
  await settle(observer);
  if ((await motionCount(observer)) !== beforeOffline)
    throw Error("Reconnect replayed a missed flight");

  // The real server commits, but the browser loses that POST response.
  // Polling may confirm the result; neither the card nor its cue may be replayed.
  await actor.bringToFront();
  let lostResponse = false;
  await contexts[0].route("**/api/sanguosha", async (route) => {
    if (route.request().method() !== "POST" || lostResponse) return route.continue();
    const response = await route.fetch();
    if (!response.ok()) throw Error("Real server rejected the lost-response fixture action");
    lostResponse = true;
    await route.abort("failed");
  });
  const beforeLost = await motionCount(actor);
  const recovered = await useEquipment("double_sword");
  await syncAll(recovered.revision);
  await contexts[0].unroute("**/api/sanguosha");
  if (!lostResponse) throw Error("POST response was not actually lost");
  const played = await actor.evaluate(() => window.__sgGateMotion.slice(-1)[0]);
  if ((await motionCount(actor)) !== beforeLost + 1 || !played)
    throw Error("Lost response duplicated or omitted an acknowledged public flight");
  const failedCount = posts.get(actor);
  await actor.waitForResponse(
    (response) =>
      response.request().method() === "GET" && response.url().includes("/api/sanguosha?"),
  );
  if (posts.get(actor) !== failedCount || (await read()).revision !== recovered.revision)
    throw Error("Lost response automatically retried the old action");

  for (let i = 0; i < 5; i++) {
    const room = await read(i);
    if (
      room.game.players.some(
        (player) =>
          player.id !== room.you &&
          (player.hand !== null || (player.role && player.role !== "lord")),
      )
    )
      throw Error("Motion-related projection leaked private state");
  }
  await actor.screenshot({ path: evidence + "/desktop.png", fullPage: true });
  await actor.setViewportSize({ width: 390, height: 844 });
  if (await actor.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    throw Error("Mobile page overflow");
  await actor.screenshot({ path: evidence + "/mobile.png", fullPage: true });
  if (errors.length) throw Error(errors.join("\n"));
  return {
    fiveIsolatedSeats: 5,
    candidateAndHandPrivacy: true,
    cancelLocal: true,
    equipment: true,
    slashJink: true,
    confirmedActions: 8,
    liveMotionInputPassThrough: true,
    committedResponseLostOnce: true,
    fastNativeDuration: fastDuration,
    motionOffKeepsText: true,
    motionPreferenceRestored: true,
    sameRevisionNoReplay: true,
    explicitRestoreNoReplay: true,
    reducedMotionNoReplay: true,
    reconnectNoReplay: true,
    mobileNoOverflow: true,
  };
};
