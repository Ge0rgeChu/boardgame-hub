import assert from "node:assert/strict";
const base = process.env.ISLE_TEST_ORIGIN || "http://localhost:4317";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+(\/[a-z0-9-]+)?$/.test(base))
  throw Error("local only");
async function post(c, body, extra = {}) {
  const r = await fetch(base + "/api/sanguosha", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: c.cookie || "",
      ...extra,
    },
    body: JSON.stringify(body),
  });
  const cookie = r.headers.get("set-cookie");
  if (cookie) c.cookie = cookie.split(";")[0];
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { error: text };
  }
  return { status: r.status, ...data };
}
async function get(c, code, since) {
  const r = await fetch(
    base +
      "/api/sanguosha?code=" +
      code +
      (since === undefined ? "" : "&since=" + since),
    { headers: { Cookie: c.cookie || "" } },
  );
  return { status: r.status, ...(r.status === 204 ? {} : await r.json()) };
}
for (let match = 0; match < 2; match++) {
  const cs = Array.from({ length: 6 }, () => ({}));
  let d = await post(cs[0], { operation: "create", name: "主测" });
  assert.equal(d.status, 200, d.error);
  const code = d.room.code;
  const joins = await Promise.all(
    cs
      .slice(1)
      .map((c, i) => post(c, { operation: "join", code, name: "客" + i })),
  );
  assert.equal(joins.filter((x) => x.status === 200).length, 4);
  const members = [
      cs[0],
      ...cs.slice(1).filter((_, i) => joins[i].status === 200),
    ],
    byId = new Map();
  for (const c of members) {
    const v = (await get(c, code)).room;
    byId.set(v.you, c);
    assert.ok(!JSON.stringify(v).includes("key"));
  }
  assert.equal((await get({}, code)).status, 401);
  assert.equal(
    (
      await post(
        members[0],
        { operation: "action", code },
        { Origin: "https://example.com" },
      )
    ).status,
    403,
  );
  async function action(c, a) {
    for (let tries = 0; tries < 12; tries++) {
      const v = (await get(c, code)).room,
        r = await post(c, {
          operation: "action",
          code,
          revision: v.revision,
          requestId: crypto.randomUUID(),
          action: a,
        });
      if (r.status === 409) continue;
      assert.equal(r.status, 200, r.error);
      return r.room;
    }
    throw Error("CAS retries exhausted");
  }
  await action(members[0], { type: "settings", includeEx: match === 0 });
  await Promise.all(
    members.map((c) => action(c, { type: "ready", ready: true })),
  );
  let r = await action(members[0], { type: "start" });
  const lord = r.players.find((p) => p.role === "lord"),
    lc = byId.get(lord.id),
    lv = (await get(lc, code)).room;
  const wrong = members.find((c) => c !== lc),
    wv = (await get(wrong, code)).room;
  assert.equal(
    (
      await post(wrong, {
        operation: "action",
        code,
        revision: wv.revision,
        requestId: crypto.randomUUID(),
        action: { type: "select", general: lv.offers[0] },
      })
    ).status,
    400,
  );
  assert.equal(wv.offers.length, 0);
  assert.equal(lv.offers.length, 5);
  assert.ok(["caocao", "liubei", "sunquan"].every(id => lv.offers.includes(id)));
  await action(lc, { type: "select", general: lv.offers[0] });
  await Promise.all(
    members
      .filter((c) => c !== lc)
      .map(async (c) => {
        const v = (await get(c, code)).room;
        assert.equal(v.offers.length, 3);
        return action(c, { type: "select", general: v.offers[0] });
      }),
  );
  r = (await get(lc, code)).room;
  assert.equal(r.phase, "active");
  const actor = r.game.pending?.actor ?? r.game.turn,
    c = byId.get(actor),
    v = (await get(c, code)).room;
  const body = {
    operation: "action",
    code,
    revision: v.revision,
    requestId: crypto.randomUUID(),
    action: {
      type: "game",
      action: v.game.pending ? { type: "pass" } : { type: "end" },
    },
  };
  const pair = await Promise.all([post(c, body), post(c, body)]);
  assert.ok(pair.every((x) => x.status === 200));
  assert.equal(pair[0].room.revision, pair[1].room.revision);
  assert.equal(pair[0].room.revision, v.revision + 1);
  assert.equal(
    (await post(c, { ...body, requestId: crypto.randomUUID() })).status,
    409,
  );
  assert.equal((await get(c, code, pair[0].room.revision)).status, 204);
  assert.equal(
    (await post(c, { operation: "join", code, name: "恢复" })).room.you,
    actor,
  );
  assert.equal(
    (
      await post(c, {
        operation: "action",
        code,
        revision: pair[0].room.revision,
        requestId: crypto.randomUUID(),
        action: { type: "leave" },
      })
    ).status,
    400,
  );
  let steps = 0;
  // A test driver, never a product bot. Uses only each authenticated projection.
  while (
    (r = (await get(lc, code)).room).phase === "active" &&
    steps++ < 1800
  ) {
    const actor = r.game.pending?.actor ?? r.game.turn,
      c = byId.get(actor),
      view = (await get(c, code)).room,
      g = view.game,
      p = g.players.find((p) => p.id === actor),
      q = g.pending;
    assert.ok(g.players.every((s) => s.id === actor || s.hand === null));
    assert.ok(!("deck" in g) && !("tasks" in g));
    assert.equal(
      g.players.filter((s) => s.role !== null).length,
      g.players.filter((s) => s.id === actor || s.role === "lord" || !s.alive)
        .length,
    );
    let a;
    if (q) {
      if (q.kind === "grace") a = { type: "take", card: g.market[0].id };
      else if (q.kind === "choose" || q.kind === "iceDiscard") {
        const t = g.players.find((s) => s.id === q.target);
        a = t.handCount
          ? { type: "choose", zone: "hand" }
          : Object.values(t.equipment).length
            ? {
                type: "choose",
                zone: "equipment",
                card: Object.values(t.equipment)[0].id,
              }
            : { type: "choose", zone: "judging", card: t.judging[0].id };
      } else a = { type: "pass" };
    } else if (g.phase === "discard")
      a = {
        type: "discard",
        cards: p.hand
          .slice(0, Math.max(0, p.handCount - p.hp))
          .map((c) => c.id),
      };
    else {
      const living = g.players.filter((s) => s.alive),
        my = living.findIndex((s) => s.id === actor),
        ranges = {
          crossbow: 1,
          double_sword: 2,
          qinggang_sword: 2,
          blade: 3,
          spear: 3,
          axe: 3,
          halberd: 4,
          kylin_bow: 5,
          ice_sword: 2,
        };
      for (const card of p.hand) {
        if (
          card.name === "slash" &&
          (g.slashUsed === 0 ||
            p.general === "zhangfei" ||
            p.equipment.weapon?.name === "crossbow")
        ) {
          const target = living.find(
            (s, i) =>
              s.id !== actor &&
              !(s.general === "zhugeliang" && s.handCount === 0) &&
              Math.max(
                1,
                Math.min(Math.abs(my - i), living.length - Math.abs(my - i)) -
                  (p.equipment.offensive ? 1 : 0) +
                  (s.equipment.defensive ? 1 : 0),
              ) <= (ranges[p.equipment.weapon?.name] ?? 1) &&
              !(
                s.equipment.armor?.name === "renwang_shield" &&
                ["club", "spade"].includes(card.suit) &&
                p.equipment.weapon?.name !== "qinggang_sword"
              ),
          );
          if (target) {
            a = { type: "play", card: card.id, targets: [target.id] };
            break;
          }
        }
        if (["duel", "savage_assault", "archery_attack"].includes(card.name)) {
          const duelTarget = living.find((s) => s.id !== actor && !(s.general === "zhugeliang" && s.handCount === 0));
          if (card.name === "duel" && !duelTarget) continue;
          a = {
            type: "play",
            card: card.id,
            targets: card.name === "duel" ? [duelTarget.id] : [],
          };
          break;
        }
      }
      a ??= { type: "end" };
    }
    await action(c, { type: "game", action: a });
  }
  assert.equal(r.phase, "finished", `match did not finish: ${steps}`);
  assert.ok(r.game.players.every((p) => p.role));
  r = await action(members[0], { type: "rematch" });
  assert.equal(r.phase, "lobby");
  assert.ok(r.players.every((p) => !p.ready && !p.role && !p.general));
  await action(members[0], { type: "leave" });
  assert.equal((await get(members[0], code)).status, 401);
  console.log({
    match: match + 1,
    steps,
    passed:
      "isolated sessions / capacity / CSRF / private selection / concurrent ready and selection / duplicate action CAS / stale rejection / reconnect / private hands and roles / complete match / rematch / lobby leave",
  });
}
