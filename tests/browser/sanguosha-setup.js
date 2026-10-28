async (page, config) => {
  const { base, hostName, runId } = config;
  if (new URL(page.url()).origin !== base) throw Error("Owned local browser only");
  const browser = page.context().browser();
  const contexts = [page.context()];
  for (let i = 1; i < 5; i++)
    contexts.push(await browser.newContext({ viewport: { width: 1366, height: 768 } }));
  for (const context of contexts) {
    await context.addInitScript(() => {
      window.__sgGateMotion = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        if (this.matches('[data-card-flight="true"]')) {
          const control = document.querySelector(".sg-request-actions button:not([disabled])");
          const bounds = control?.getBoundingClientRect();
          const hit =
            bounds &&
            document.elementFromPoint(
              bounds.left + bounds.width / 2,
              bounds.top + bounds.height / 2,
            );
          window.__sgGateMotion.push({
            sequence: this.dataset.presentationSequence,
            phase: this.dataset.presentationPhase,
            duration: typeof args[1] === "number" ? args[1] : args[1]?.duration,
            inputPassThrough: !!control && hit?.closest("button") === control,
          });
        }
        return animate.apply(this, args);
      };
    });
  }
  async function post(index, body) {
    const response = await contexts[index].request.post(base + "/api/sanguosha", {
      headers: { Origin: base },
      data: body,
    });
    const result = await response.json();
    if (!response.ok()) throw Error(result.error || String(response.status()));
    return result.room;
  }
  const initial = await post(0, { operation: "create", name: hostName });
  const code = initial.code;
  for (let i = 1; i < 5; i++)
    await post(i, { operation: "join", code, name: `Gate-${runId}-${i}` });
  const read = async (index) => {
    const response = await contexts[index].request.get(base + "/api/sanguosha?code=" + code);
    if (!response.ok()) throw Error("Read failed");
    return (await response.json()).room;
  };
  const act = async (index, action) => {
    const room = await read(index);
    return post(index, {
      operation: "action",
      code,
      revision: room.revision,
      requestId: crypto.randomUUID(),
      action,
    });
  };
  for (let i = 0; i < 5; i++) await act(i, { type: "ready", ready: true });
  await act(0, { type: "start" });
  const views = await Promise.all(contexts.map((_, i) => read(i)));
  const lord = views.findIndex((view) => view.offers.length === 5);
  if (lord < 0 || views.some((view, i) => i !== lord && view.offers.length))
    throw Error("Candidate privacy failed");
  await act(lord, { type: "select", general: "sunquan" });
  const offers = [];
  for (let i = 0; i < 5; i++)
    if (i !== lord) {
      const view = await read(i);
      if (view.offers.length !== 3) throw Error("Expected three private offers");
      offers.push(...view.offers);
      await act(i, { type: "select", general: view.offers[0] });
    }
  if (new Set(offers).size !== 12) throw Error("Candidate offers overlap");
  const seats = [];
  for (let i = 0; i < 5; i++) {
    const room = await read(i);
    if (
      room.game.players.some(
        (player) =>
          player.id !== room.you &&
          (player.hand !== null || (player.role && player.role !== "lord")),
      )
    )
      throw Error("Private hands/roles leaked");
    seats.push({ id: room.you, name: room.players.find((player) => player.id === room.you).name });
  }
  return { code, hostName, seats, candidatePrivacy: true, privateViews: true };
};
