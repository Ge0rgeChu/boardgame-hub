import { create, player, apply, type Game, type Action, type Role } from "./game";
import { translate, type Lang, type Params } from "../i18n/core";
import { avalon, type AvalonKey } from "./messages";
export type Move = { who: number; a: Action };
export type Scene = { title: string; text: string; g: Game; moves: Move[]; preset?: string };
const m = (who: number, a: Action): Move => ({ who, a });
export function training(lang: Lang = "zh") {
  const scenes: Scene[] = [];
  let g: Game;
  const t = (key: AvalonKey, params?: Params) => translate(avalon, lang, key, params),
    names = ["", ...t("avalon.tut.names").split(" ")],
    friends = { p1: names[1], p2: names[2] },
    scene = (n: number | "vision", part: "title" | "text" | "preset", params?: Params) =>
      t(`avalon.tut.${n}.${part}` as AvalonKey, { ...friends, ...params });
  const fresh = (n = 5, role: Role = "loyal") => {
    const x = create("TUTORIAL", player("t0", t("avalon.you")), n);
    for (let i = 1; i < n; i++) x.players.push(player("t" + i, names[i]));
    x.roles =
      n === 5
        ? ["loyal", "merlin", "percival", "assassin", "morgana"]
        : ["loyal", "merlin", "percival", "loyal", "assassin", "morgana", "mordred"];
    if (role !== "loyal") {
      const index = x.roles.indexOf(role);
      [x.roles[0], x.roles[index]] = [x.roles[index], x.roles[0]];
    }
    x.phase = "reveal";
    x.leader = 0;
    return x;
  };
  const add = (title: string, text: string, moves: Move[] = [], preset?: string) => {
    scenes.push({ title, text, g: structuredClone(g), moves, preset });
    for (const move of moves) g = apply(g, g.players[move.who].id, move.a, () => 0.5);
  };
  g = fresh();
  add(
    scene(1, "title"),
    scene(1, "text"),
    [m(0, { type: "ack" }), ...[1, 2, 3, 4].map((who) => m(who, { type: "ack" }))],
    scene(1, "preset"),
  );
  add(
    scene(2, "title"),
    scene(2, "text"),
    [0, 1, 2, 3, 4].map((who) => m(who, { type: "end-speech" })),
  );
  add(scene(3, "title"), scene(3, "text"), [m(0, { type: "propose", team: [0, 1] })]);
  add(scene(4, "title"), scene(4, "text"), [
    m(0, { type: "vote", choice: true }),
    ...[1, 2, 3, 4].map((who) => m(who, { type: "vote", choice: who !== 3 })),
  ]);
  add(scene(5, "title"), scene(5, "text"), [m(0, { type: "continue" })]);
  add(scene(6, "title"), scene(6, "text"), [
    m(0, { type: "quest", choice: true }),
    m(1, { type: "quest", choice: true }),
  ]);
  add(scene(7, "title"), scene(7, "text"), [m(0, { type: "continue" })]);
  add(
    scene(8, "title"),
    scene(8, "text"),
    [1, 2, 3, 4, 0].map((who) => m(who, { type: "end-speech" })),
  );
  add(scene(9, "title"), scene(9, "text"), [m(1, { type: "propose", team: [0, 1, 3] })]);
  add(scene(10, "title"), scene(10, "text"), [
    m(0, { type: "vote", choice: false }),
    ...[1, 2, 3, 4].map((who) => m(who, { type: "vote", choice: who === 3 })),
  ]);
  add(scene(11, "title"), scene(11, "text"), [m(1, { type: "continue" })]);
  g = fresh(5, "morgana");
  g.phase = "quest";
  g.team = [0, 1];
  add(
    scene(12, "title"),
    scene(12, "text"),
    [m(0, { type: "quest", choice: false }), m(1, { type: "quest", choice: true })],
    scene(12, "preset"),
  );
  add(scene(13, "title"), scene(13, "text"), [m(0, { type: "continue" })]);
  g = fresh(7);
  g.phase = "quest";
  g.quests = [
    { team: [0, 1], fails: 0, success: true },
    { team: [1, 2, 4], fails: 1, success: false },
    { team: [0, 2, 3], fails: 0, success: true },
  ];
  g.team = [0, 1, 3, 4];
  add(
    scene(14, "title"),
    scene(14, "text"),
    [
      m(0, { type: "quest", choice: true }),
      m(1, { type: "quest", choice: true }),
      m(3, { type: "quest", choice: true }),
      m(4, { type: "quest", choice: false }),
    ],
    scene(14, "preset"),
  );
  add(scene(15, "title"), scene(15, "text"), [m(4, { type: "assassinate", target: 0 })]);
  add(scene(16, "title"), scene(16, "text"));
  g = fresh();
  g.phase = "vote";
  g.rejects = 4;
  g.team = [0, 1];
  add(
    scene(17, "title"),
    scene(17, "text"),
    [
      m(0, { type: "vote", choice: false }),
      ...[1, 2, 3, 4].map((who) => m(who, { type: "vote", choice: false })),
    ],
    scene(17, "preset"),
  );
  g = fresh(5, "assassin");
  g.phase = "assassinate";
  g.quests = Array.from({ length: 3 }, () => ({ team: [0, 1], fails: 0, success: true }));
  add(
    scene(18, "title"),
    scene(18, "text"),
    [m(0, { type: "assassinate", target: 1 })],
    scene(18, "preset"),
  );
  add(scene(19, "title"), scene(19, "text"));
  for (const role of ["merlin", "percival", "mordred", "oberon"] as Role[]) {
    g = fresh(10);
    g.roles = [
      "loyal",
      "merlin",
      "percival",
      "assassin",
      "morgana",
      "mordred",
      "oberon",
      "loyal",
      "loyal",
      "loyal",
    ];
    const i = g.roles.indexOf(role);
    [g.roles[0], g.roles[i]] = [g.roles[i], g.roles[0]];
    g.options = ["percival", "morgana", "mordred", "oberon"];
    g.capacity = 10;
    add(
      scene("vision", "title", { role: t(`avalon.role.${role}`) }),
      scene("vision", "text"),
      [],
      scene("vision", "preset"),
    );
  }
  return scenes;
}
