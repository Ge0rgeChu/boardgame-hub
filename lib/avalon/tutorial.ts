import { create, player, apply, type Game, type Action, type Role } from "./game";
export type Move = { who: number; a: Action };
export type Scene = { title: string; text: string; g: Game; moves: Move[]; preset?: string };
const m = (who: number, a: Action): Move => ({ who, a });
export function training() {
  const scenes: Scene[] = [];
  let g: Game;
  const fresh = (n = 5, role: Role = "loyal") => {
    const x = create("TUTORIAL", player("t0", "你"), n);
    for (let i = 1; i < n; i++)
      x.players.push(
        player(
          "t" + i,
          ["", "海风", "松林", "暮色", "星河", "白鹭", "青石", "远山", "麦田", "渡鸦"][i],
        ),
      );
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
    "先看自己的身份",
    "点击查看身份。你是忠臣，没有额外名单。确认后等待其他四位模拟朋友；正式对局请用你们自己的语音交流。",
    [m(0, { type: "ack" }), ...[1, 2, 3, 4].map((who) => m(who, { type: "ack" }))],
    "本教程使用固定身份与模拟选择，不代表推荐推理答案。",
  );
  add(
    "先发言，再决定人选",
    "现在还没有提名队伍。先交流你的人选建议，再点结束发言交给下一位；一圈结束后才由队长选队。逐人交接是网站桌规，官方允许自由讨论。",
    [0, 1, 2, 3, 4].map((who) => m(who, { type: "end-speech" })),
  );
  add(
    "队长选两位队员",
    "保留所有座位可查看。这次选择你和海风，提交两人队伍；队长不一定要带自己。",
    [m(0, { type: "propose", team: [0, 1] })],
  );
  add("全员秘密表决", "这次投赞成。朋友们也会投票，收齐才统一公布；没上任务队伍的人也要投。", [
    m(0, { type: "vote", choice: true }),
    ...[1, 2, 3, 4].map((who) => m(who, { type: "vote", choice: who !== 3 })),
  ]);
  add("先看公开票型", "四票赞成，一票反对，队伍通过。赞成票本身不能证明身份；本次队长确认继续。", [
    m(0, { type: "continue" }),
  ]);
  add(
    "忠臣只能交成功",
    "你在队伍中，需要亲自封存成功牌。失败选项保留但不可使用；朋友的任务选择仍然保密。",
    [m(0, { type: "quest", choice: true }), m(1, { type: "quest", choice: true })],
  );
  add(
    "任务牌不对应玩家",
    "两张成功，第一次任务成功。记录只说明这支队伍的结果，不标注出牌者。点击继续轮换队长。",
    [m(0, { type: "continue" })],
  );
  add(
    "新任务先讨论",
    "换海风当队长，先讨论这次带谁。海风开始发言，最后轮到你；讨论结束后再确定队伍。",
    [1, 2, 3, 4, 0].map((who) => m(who, { type: "end-speech" })),
  );
  add("观察朋友当队长", "海风提名下一支三人队伍。你可以观察队伍，但不能替队长改人。", [
    m(1, { type: "propose", team: [0, 1, 3] }),
  ]);
  add("反对也是正常选择", "这次投反对；模拟朋友多数反对，队伍被否决，不会消耗任务次数。", [
    m(0, { type: "vote", choice: false }),
    ...[1, 2, 3, 4].map((who) => m(who, { type: "vote", choice: who === 3 })),
  ]);
  add("被否决后换队长", "这轮仍是第二次任务，连续否决变成一。海风确认后，队长交给松林。", [
    m(1, { type: "continue" }),
  ]);
  g = fresh(5, "morgana");
  g.phase = "quest";
  g.team = [0, 1];
  add(
    "邪恶可以潜伏，也可以破坏",
    "这段切换到莫甘娜视角。你能选择成功或失败，这次选择失败；红色失败牌在提交前需要确认。",
    [m(0, { type: "quest", choice: false }), m(1, { type: "quest", choice: true })],
    "独立练习：你是莫甘娜，一支两人队伍已通过。",
  );
  add("一张失败通常就够了", "任务出现一张失败，邪恶拿下一次任务。谁出的失败仍然不会公布。", [
    m(0, { type: "continue" }),
  ]);
  g = fresh(7);
  g.phase = "quest";
  g.quests = [
    { team: [0, 1], fails: 0, success: true },
    { team: [1, 2, 4], fails: 1, success: false },
    { team: [0, 2, 3], fails: 0, success: true },
  ];
  g.team = [0, 1, 3, 4];
  add(
    "七人局第四次任务的例外",
    "第四次任务要至少两张失败。这次你出成功，朋友们合计只出一张失败，任务仍成功，进入刺杀。",
    [
      m(0, { type: "quest", choice: true }),
      m(1, { type: "quest", choice: true }),
      m(3, { type: "quest", choice: true }),
      m(4, { type: "quest", choice: false }),
    ],
    "七人局，预设前面两次成功、一次失败。",
  );
  add("三次成功还没结束", "现在由刺客最终指认。其他人只能观察；身份仍未公开，讨论后刺客再确认。", [
    m(4, { type: "assassinate", target: 0 }),
  ]);
  add("梅林幸存，正义获胜", "刺客猜错，全体身份现在才公开。回顾队伍和票型；任务牌仍不追溯到个人。");
  g = fresh();
  g.phase = "vote";
  g.rejects = 4;
  g.team = [0, 1];
  add(
    "第五次否决会直接结束",
    "独立练习：这轮已经连续否决四次。这次继续反对，邪恶因第五次否决直接获胜。",
    [
      m(0, { type: "vote", choice: false }),
      ...[1, 2, 3, 4].map((who) => m(who, { type: "vote", choice: false })),
    ],
    "快进到同一任务的第五支候选队伍。",
  );
  g = fresh(5, "assassin");
  g.phase = "assassinate";
  g.quests = Array.from({ length: 3 }, () => ({ team: [0, 1], fails: 0, success: true }));
  add(
    "刺客的最终选择",
    "切换刺客视角。这次选择海风，再确认刺杀。线上由你们自己推理，网站不会提示梅林。",
    [m(0, { type: "assassinate", target: 1 })],
    "固定刺客视角；海风在这段练习中是梅林。",
  );
  add("命中梅林，邪恶翻盘", "即使三次任务成功，梅林被刺中仍是邪恶获胜。");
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
      "身份视野：" +
        (
          { merlin: "梅林", percival: "派西维尔", mordred: "莫德雷德", oberon: "奥伯伦" } as Record<
            string,
            string
          >
        )[role],
      "打开身份卡查看你的名单。名单只表达规则允许知道的信息；不会显示对方的具体邪恶角色。",
      [],
      "十人角色沙盘：开启全部特殊角色，逐一练习私人视野。",
    );
  }
  return scenes;
}
