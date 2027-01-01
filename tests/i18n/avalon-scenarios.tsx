// Renders Avalon screens to static HTML for the zh identity check.
// The same scenarios were rendered from the pre-i18n code to produce
// tests/i18n/fixtures/avalon-zh.json; the zh output must stay byte-identical.
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  apply,
  create,
  player,
  project,
  roleDeck,
  ROLES,
  type Action,
  type Game,
  type Role,
} from "../../src/lib/avalon/game";
import { training } from "../../src/lib/avalon/tutorial";
import { Table, Manual, RoleCard } from "../../src/components/avalon/table";
import { Lobby, Tutorial } from "../../src/components/avalon/app";

type Wrap = (node: ReactNode) => ReactElement;
const fixed = () => 0.42;
const noop = async () => true;

function seated(n: number, options?: Role[]) {
  const g = create("ATESTROOM", player("k0", "甲"), n);
  for (let i = 1; i < n; i++) g.players.push(player("k" + i, "乙丙丁戊己庚辛壬癸"[i - 1]));
  if (options) g.options = options;
  return g;
}
function started(n: number, options?: Role[]) {
  let g = seated(n, options);
  g.players.forEach((p) => (p.ready = true));
  g = apply(g, g.host, { type: "start" }, fixed, 1000);
  return g;
}
const act = (g: Game, who: number, a: Action) => apply(g, g.players[who].id, a, fixed, 1000);
function walk(g: Game, moves: [number, Action][]) {
  const states = [g];
  for (const [who, a] of moves) states.push((g = act(g, who, a)));
  return states;
}

/** Every rendered screen, keyed by a stable name. */
export function renderAvalon(wrap: Wrap) {
  const out: Record<string, string> = {};
  const html = (node: ReactNode) => renderToStaticMarkup(wrap(node));
  const table = (name: string, g: Game) => {
    for (let seat = 0; seat < g.players.length; seat++)
      out[`table/${name}/seat${seat}`] = html(
        <Table g={project(g, g.players[seat].id)} send={noop} busy={false} />,
      );
  };

  // Lobby: host and guest, valid and invalid role settings, timers.
  const lobby = seated(5);
  out["lobby/host-partial"] = html(
    <Lobby g={project(lobby, lobby.host)} send={noop} busy={false} onLeave={() => {}} />,
  );
  out["lobby/guest-partial"] = html(
    <Lobby g={project(lobby, lobby.players[1].id)} send={noop} busy={false} onLeave={() => {}} />,
  );
  for (const n of [5, 7, 10]) {
    const full = seated(n);
    full.players[1].ready = true;
    full.discussionSeconds = n === 7 ? 120 : 0;
    out[`lobby/full-${n}-host`] = html(
      <Lobby g={project(full, full.host)} send={noop} busy={false} onLeave={() => {}} />,
    );
    out[`lobby/full-${n}-guest`] = html(
      <Lobby g={project(full, full.players[1].id)} send={noop} busy={false} onLeave={() => {}} />,
    );
  }

  // Engine-driven games through every phase, from each seat.
  let g = started(5);
  const five = walk(g, [...[0, 1, 2, 3, 4].map((i) => [i, { type: "ack" }] as [number, Action])]);
  five.forEach((s, i) => table(`five-reveal-${i}`, s));
  g = five.at(-1)!;
  const speech = g.speech!.order;
  const talk = walk(
    g,
    speech.map((seat) => [seat, { type: "end-speech" }] as [number, Action]),
  );
  talk.forEach((s, i) => table(`five-speech-${i}`, s));
  g = talk.at(-1)!;
  const leader = g.leader;
  const voted = walk(g, [
    [leader, { type: "propose", team: [0, 1] }],
    [0, { type: "vote", choice: true }],
    [1, { type: "vote", choice: true }],
    [2, { type: "vote", choice: false }],
    [3, { type: "vote", choice: true }],
    [4, { type: "vote", choice: false }],
  ]);
  voted.forEach((s, i) => table(`five-vote-${i}`, s));
  g = act(voted.at(-1)!, leader, { type: "continue" });
  table("five-quest", g);
  const evilSeat = g.roles.findIndex((r) => ROLES[r].evil);
  const questers = [0, 1];
  const quested = walk(
    g,
    questers.map((i) => [i, { type: "quest", choice: !(i === evilSeat) }] as [number, Action]),
  );
  quested.forEach((s, i) => table(`five-quest-${i}`, s));

  // Rejected team and five rejections.
  let r = started(5);
  for (let i = 0; i < 5; i++) r = act(r, i, { type: "ack" });
  for (const seat of r.speech!.order) r = act(r, seat, { type: "end-speech" });
  r = act(r, r.leader, { type: "propose", team: [2, 3] });
  for (let i = 0; i < 5; i++) r = act(r, i, { type: "vote", choice: false });
  table("five-rejected", r);
  const rejected = structuredClone(r);
  rejected.phase = "vote";
  rejected.rejects = 4;
  rejected.votes = {};
  let five5 = rejected;
  for (let i = 0; i < 5; i++) five5 = act(five5, i, { type: "vote", choice: false });
  table("five-rejects-end", five5);

  // Seven players, quest four (two fails needed), ordered discussion after the team, timers.
  const seven = started(7, ["percival", "morgana", "mordred"]);
  seven.phase = "team";
  seven.discussionBeforeTeam = false;
  seven.orderedDiscussion = true;
  seven.discussionSeconds = 120;
  seven.discussionStarted = Date.now();
  seven.quests = [
    { team: [0, 1], fails: 0, success: true },
    { team: [1, 2, 4], fails: 1, success: false },
    { team: [0, 2, 3], fails: 0, success: true },
  ];
  table("seven-team-q4", seven);
  const proposed = act(seven, seven.leader, { type: "propose", team: [0, 1, 2, 3] });
  table("seven-discussion", proposed);
  const untimed = structuredClone(seven);
  untimed.orderedDiscussion = false;
  table("seven-free-discussion", untimed);
  const q4 = structuredClone(seven);
  q4.phase = "quest";
  q4.team = [0, 1, 2, 3];
  table("seven-quest4", q4);

  // Assassination and endings.
  const end = started(5);
  end.phase = "assassinate";
  end.quests = Array.from({ length: 3 }, () => ({ team: [0, 1], fails: 0, success: true }));
  table("assassinate", end);
  const assassin = end.roles.indexOf("assassin"),
    merlin = end.roles.indexOf("merlin"),
    other = end.roles.findIndex((x, i) => i !== assassin && i !== merlin);
  table("finished-hit", act(end, assassin, { type: "assassinate", target: merlin }));
  table("finished-miss", act(end, assassin, { type: "assassinate", target: other }));
  const failed = started(5);
  failed.phase = "quest";
  failed.team = [0, 1];
  failed.quests = Array.from({ length: 2 }, () => ({ team: [0, 1], fails: 1, success: false }));
  const evil = failed.roles.findIndex((x) => ROLES[x].evil);
  failed.team = [evil, (evil + 1) % 5];
  let f = act(failed, evil, { type: "quest", choice: false });
  f = act(f, (evil + 1) % 5, { type: "quest", choice: true });
  table("finished-three-fails", f);

  // Tutorial scenes, as the lesson panel shows them.
  const store: Record<string, string> = {};
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => void (store[k] = v),
    removeItem: (k: string) => void delete store[k],
  } as Storage;
  const scenes = training();
  for (let i = 0; i < scenes.length; i++) {
    store["avalon-guide"] = String(i);
    store["avalon-guide-version"] = "4";
    out[`tutorial/${i}`] = html(<Tutorial onExit={() => {}} />);
  }

  // Manual and role cards.
  out["manual"] = html(<Manual open close={() => {}} />);
  for (const role of Object.keys(ROLES) as Role[])
    out[`role/${role}`] = html(<RoleCard role={role} />);
  out["deck/10"] = roleDeck(10, ["percival", "morgana", "mordred", "oberon"]).join(",");
  return out;
}
