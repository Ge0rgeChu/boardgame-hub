"use client";
import { lazy, Suspense, useEffect, useState } from "react";
import { BookOpen, Dices, Users } from "lucide-react";
import { PrintArt } from "./print-art";

// Each game is loaded only when it is opened, so the hall does not ship every table.
const loaders = {
  avalon: () => import("./avalon/app"),
  world: () => import("./world/app"),
  isle: () => import("./isle"),
};
const Avalon = lazy(loaders.avalon);
const WorldApp = lazy(loaders.world);
const Isle = lazy(loaders.isle);

function prefetch(game: keyof typeof loaders) {
  loaders[game]().catch(() => {});
}

const GAMES = [
  {
    id: "avalon" as const,
    title: "阿瓦隆",
    edition: "圆桌密议",
    players: "5–10 人",
    alt: "烛光圆桌与湖畔城堡",
    description: "组队、表决、秘密执行任务。在朋友的言语与选择之间，找出值得信任的人。",
    detail: "经典角色 · 实战教学",
  },
  {
    id: "world" as const,
    title: "大富翁",
    edition: "世界巡游",
    players: "2–6 人",
    alt: "世界巡游的城市与港口",
    description:
      "买地收租，和朋友谈一笔交易。踩中自己的地产可以升级，翻开机会与命运，留一张道具应对意外。",
    detail: "48 张事件 · 8 种普通道具",
  },
  {
    id: "isle" as const,
    title: "卡坦岛",
    edition: "海屿棋局",
    players: "3–6 人",
    alt: "卡坦岛的森林、麦田与海岸",
    description: "用手里的资源交换所需，修路、建村庄。选好落脚点，率先拿到 10 分。",
    detail: "基础版 / 5–6 人扩展",
  },
];

export default function GameHall() {
  const [selected, setSelected] = useState<"world" | "isle" | "avalon" | null>(null),
    [ready, setReady] = useState(false);
  useEffect(() => {
    const p = new URL(location.href).searchParams,
      game = p.get("game"),
      room = p.get("room");
    setSelected(
      game === "avalon" || (room?.startsWith("A") && room.length === 9)
        ? "avalon"
        : game === "world" || (room?.startsWith("W") && room.length === 9)
          ? "world"
          : game === "isle" || room
            ? "isle"
            : null,
    );
    setReady(true);
  }, []);
  function choose(game: "world" | "isle" | "avalon" | null) {
    const u = new URL(location.href);
    u.searchParams.delete("room");
    if (game) u.searchParams.set("game", game);
    else u.searchParams.delete("game");
    history.replaceState(null, "", u);
    setSelected(game);
    window.scrollTo(0, 0);
  }
  const loading = <div className="loading-room">正在打开棋牌室…</div>;
  if (!ready) return loading;
  if (selected)
    return (
      <Suspense fallback={loading}>
        {selected === "avalon" ? (
          <Avalon onExit={() => choose(null)} />
        ) : selected === "world" ? (
          <WorldApp onExit={() => choose(null)} />
        ) : (
          <Isle onExit={() => choose(null)} />
        )}
      </Suspense>
    );
  return (
    <main className="game-hall print-hall">
      <header className="hall-header">
        <div className="hall-brand">
          <span aria-hidden="true">
            <Dices size={25} />
          </span>
          <h1>棋牌室</h1>
        </div>
        <p className="hall-access">无需注册 · 凭房间码加入</p>
      </header>
      <div className="hall-section-heading">
        <h2>选择游戏</h2>
        <span>
          <BookOpen size={16} />
          三款实战教学 · 三国杀多种玩法
        </span>
      </div>
      <section className="hall-games" aria-label="选择桌游">
        {GAMES.map((game, index) => (
          <article
            className={`hall-game ${game.id}`}
            key={game.id}
            onPointerEnter={() => prefetch(game.id)}
            onFocus={() => prefetch(game.id)}
          >
            <button
              className="hall-art"
              onClick={() => choose(game.id)}
              aria-label={`进入${game.title}`}
            >
              <PrintArt
                art={game.id}
                alt={game.alt}
                sizes="(max-width: 650px) calc(100vw - 44px), (max-width: 700px) calc((100vw - 76px) / 2), (max-width: 1100px) calc((100vw - 88px) / 2), (max-width: 1256px) calc((100vw - 128px) / 4), 282px"
                fetchPriority={index === 0 ? "high" : "auto"}
                loading={index === 0 ? "eager" : "lazy"}
              />
            </button>
            <div className="hall-game-body">
              <div className="hall-game-label">
                <span>{game.edition}</span>
                <span>
                  <Users size={15} />
                  {game.players}
                </span>
              </div>
              <h2>{game.title}</h2>
              <p>{game.description}</p>
              <div className="hall-game-bottom">
                <span>{game.detail}</span>
                <button onClick={() => choose(game.id)}>进入游戏</button>
              </div>
            </div>
          </article>
        ))}
        <article className="hall-game sanguosha">
          <button
            className="hall-art"
            onClick={() => {
              location.href = "/sanguosha";
            }}
            aria-label="进入三国杀经典版"
          >
            <img
              src="/sanguosha/generals/100201.webp"
              alt="三国杀原版关羽肖像"
              width={574}
              height={761}
              loading="lazy"
              decoding="async"
              style={{ objectPosition: "center 25%" }}
            />
          </button>
          <div className="hall-game-body">
            <div className="hall-game-label">
              <span>经典版 · 多种玩法</span>
              <span>
                <Users size={15} />
                2–10 人
              </span>
            </div>
            <h2>三国杀</h2>
            <p>身份、三将对决、斗地主与团队战。经典 25 将，支持掉线恢复与回应时限。</p>
            <div className="hall-game-bottom">
              <span>标准牌＋EX · 规则速查</span>
              <button
                onClick={() => {
                  location.href = "/sanguosha";
                }}
              >
                进入游戏
              </button>
            </div>
          </div>
        </article>
      </section>
      <footer className="hall-footer">
        <p>创建房间后，把邀请链接发给朋友。</p>
        <span>非官方桌游改编 · 三国杀使用原版数字素材</span>
      </footer>
    </main>
  );
}
