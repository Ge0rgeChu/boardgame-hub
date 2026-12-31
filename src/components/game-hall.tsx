"use client";
import { withBase } from "@/lib/base-path";
import { lazy, Suspense, useEffect, useState } from "react";
import { BookOpen, Dices, Users } from "lucide-react";
import { PrintArt } from "./print-art";
import { LanguageToggle } from "./language-toggle";
import { Brand, TopBar } from "./shared/top-bar";
import { UiButton } from "./shared/ui-button";
import { PageFooter } from "./shared/entry";
import { bundle } from "@/lib/i18n/core";
import { useLang, useT } from "@/lib/i18n/react";

// Each game is loaded only when it is opened, so the hall does not ship every table.
const loaders = {
  avalon: () => import("./avalon/app"),
  world: () => import("./world/app"),
  isle: () => import("./isle/isle"),
};
const Avalon = lazy(loaders.avalon);
const WorldApp = lazy(loaders.world);
const Isle = lazy(loaders.isle);

function prefetch(game: keyof typeof loaders) {
  loaders[game]().catch(() => {});
}

// The hall's Chinese copy stays in this file: scripts/subset-fonts.py builds the
// critical font subset from it, and reads the serif headings from the *.title keys.
export const hall = bundle(
  {
    loading: "正在打开棋牌室…",
    "brand.title": "棋牌室",
    access: "无需注册 · 凭房间码加入",
    "choose.title": "选择游戏",
    tutorials: "三款实战教学 · 三国杀多种玩法",
    gamesLabel: "选择桌游",
    enterGame: "进入{title}",
    play: "进入游戏",
    "avalon.title": "阿瓦隆",
    "avalon.edition": "圆桌密议",
    "avalon.players": "5–10 人",
    "avalon.alt": "烛光圆桌与湖畔城堡",
    "avalon.description": "组队、表决、秘密执行任务。在朋友的言语与选择之间，找出值得信任的人。",
    "avalon.detail": "经典角色 · 实战教学",
    "world.title": "大富翁",
    "world.edition": "世界巡游",
    "world.players": "2–6 人",
    "world.alt": "世界巡游的城市与港口",
    "world.description":
      "买地收租，和朋友谈一笔交易。踩中自己的地产可以升级，翻开机会与命运，留一张道具应对意外。",
    "world.detail": "48 张事件 · 8 种普通道具",
    "isle.title": "卡坦岛",
    "isle.edition": "海屿棋局",
    "isle.players": "2–6 人",
    "isle.alt": "卡坦岛的森林、麦田与海岸",
    "isle.description": "用手里的资源交换所需，修路、建村庄。选好落脚点，率先拿到 10 分。",
    "isle.detail": "基础版 / 5–6 人扩展",
    "sanguosha.title": "三国杀",
    "sanguosha.enter": "进入三国杀经典版",
    "sanguosha.alt": "三国杀原版关羽肖像",
    "sanguosha.edition": "经典版 · 多种玩法",
    "sanguosha.players": "2–10 人",
    "sanguosha.description": "身份、三将对决、斗地主与团队战。经典 25 将，支持掉线恢复与回应时限。",
    "sanguosha.detail": "标准牌＋EX · 规则速查",
    invite: "创建房间后，把邀请链接发给朋友。",
    credit: "非官方桌游改编 · 三国杀使用原版数字素材",
  },
  {
    loading: "Opening the game hall…",
    "brand.title": "Boardgame Hub",
    access: "No sign-up · Join with a room code",
    "choose.title": "Choose a game",
    tutorials: "Tutorials for three games · Several Sanguosha modes",
    gamesLabel: "Choose a board game",
    enterGame: "Play {title}",
    play: "Play",
    "avalon.title": "Avalon",
    "avalon.edition": "The Round Table",
    "avalon.players": "5–10 players",
    "avalon.alt": "A candlelit round table and a lakeside castle",
    "avalon.description":
      "Build teams, vote and carry out secret quests. Work out who you can trust from what your friends say and do.",
    "avalon.detail": "Classic roles · Interactive tutorial",
    "world.title": "World Tour",
    "world.edition": "Monopoly-style",
    "world.players": "2–6 players",
    "world.alt": "Cities and harbors on the world tour",
    "world.description":
      "Buy property, collect rent and strike deals with friends. Upgrade property you land on again, draw Chance and Fate cards, and keep an item for emergencies.",
    "world.detail": "48 event cards · 8 standard items",
    "isle.title": "Catan",
    "isle.edition": "ISLE",
    "isle.players": "2–6 players",
    "isle.alt": "Forests, wheat fields and coastline of Catan",
    "isle.description":
      "Trade for the resources you need and build roads and settlements. Pick good starting spots and be the first to reach 10 points.",
    "isle.detail": "Base game / 5–6 player extension",
    "sanguosha.title": "Sanguosha",
    "sanguosha.enter": "Play Sanguosha, classic edition",
    "sanguosha.alt": "Original Sanguosha portrait of Guan Yu",
    "sanguosha.edition": "Classic · Several modes",
    "sanguosha.players": "2–10 players",
    "sanguosha.description":
      "Identity mode, three-general duels, Dou Dizhu and team battles. The classic 25 generals, with reconnection and response time limits.",
    "sanguosha.detail": "Standard deck + EX · Quick rules",
    invite: "Create a room, then send the invite link to your friends.",
    credit: "Unofficial adaptations · Sanguosha uses the original digital art",
  },
);
// Shown only in English, on games that have not been translated yet.
const CHINESE_ONLY = "Currently in Chinese only";
const TRANSLATED = new Set<string>(["avalon", "isle", "world", "sanguosha"]);

const GAMES = ["avalon", "world", "isle"] as const;
type Game = (typeof GAMES)[number];

export default function GameHall() {
  const [selected, setSelected] = useState<Game | null>(null),
    [ready, setReady] = useState(false);
  const { lang } = useLang(),
    t = useT(hall);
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
  function choose(game: Game | null) {
    const u = new URL(location.href);
    u.searchParams.delete("room");
    if (game) u.searchParams.set("game", game);
    else u.searchParams.delete("game");
    history.replaceState(null, "", u);
    setSelected(game);
    window.scrollTo(0, 0);
  }
  const note = (game: string) =>
    lang === "en" && !TRANSLATED.has(game) ? (
      <p className="hall-lang-note">{CHINESE_ONLY}</p>
    ) : null;
  const loading = <div className="loading-room">{t("loading")}</div>;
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
    <main className="game-hall print-hall ui-page">
      <TopBar brand={<Brand icon={<Dices size={27} />} name={t("brand.title")} heading />}>
        <span className="ui-topbar-note">{t("access")}</span>
        <LanguageToggle />
      </TopBar>
      <div className="hall-section-heading">
        <h2>{t("choose.title")}</h2>
        <span>
          <BookOpen size={16} />
          {t("tutorials")}
        </span>
      </div>
      <section className="hall-games" aria-label={t("gamesLabel")}>
        {GAMES.map((game, index) => (
          <article
            className={`hall-game ${game}`}
            key={game}
            onPointerEnter={() => prefetch(game)}
            onFocus={() => prefetch(game)}
          >
            <button
              className="hall-art"
              onClick={() => choose(game)}
              aria-label={t("enterGame", { title: t(`${game}.title`) })}
            >
              <PrintArt
                art={game}
                alt={t(`${game}.alt`)}
                sizes="(max-width: 650px) calc(100vw - 44px), (max-width: 700px) calc((100vw - 76px) / 2), (max-width: 1100px) calc((100vw - 88px) / 2), (max-width: 1256px) calc((100vw - 128px) / 4), 282px"
                fetchPriority={index === 0 ? "high" : "auto"}
                loading={index === 0 ? "eager" : "lazy"}
              />
            </button>
            <div className="hall-game-body">
              <div className="hall-game-label">
                <span>{t(`${game}.edition`)}</span>
                <span>
                  <Users size={15} />
                  {t(`${game}.players`)}
                </span>
              </div>
              <h2>{t(`${game}.title`)}</h2>
              <p>{t(`${game}.description`)}</p>
              {note(game)}
              <div className="hall-game-bottom">
                <span>{t(`${game}.detail`)}</span>
                <UiButton kind="primary" block onClick={() => choose(game)}>
                  {t("play")}
                </UiButton>
              </div>
            </div>
          </article>
        ))}
        <article className="hall-game sanguosha">
          <button
            className="hall-art"
            onClick={() => {
              location.href = withBase("/sanguosha");
            }}
            aria-label={t("sanguosha.enter")}
          >
            <img
              src={withBase("/sanguosha/generals/100201.webp")}
              alt={t("sanguosha.alt")}
              width={574}
              height={761}
              loading="lazy"
              decoding="async"
              style={{ objectPosition: "center 25%" }}
            />
          </button>
          <div className="hall-game-body">
            <div className="hall-game-label">
              <span>{t("sanguosha.edition")}</span>
              <span>
                <Users size={15} />
                {t("sanguosha.players")}
              </span>
            </div>
            <h2>{t("sanguosha.title")}</h2>
            <p>{t("sanguosha.description")}</p>
            {note("sanguosha")}
            <div className="hall-game-bottom">
              <span>{t("sanguosha.detail")}</span>
              <UiButton
                kind="primary"
                block
                onClick={() => {
                  location.href = withBase("/sanguosha");
                }}
              >
                {t("play")}
              </UiButton>
            </div>
          </div>
        </article>
      </section>
      <PageFooter>
        <span>{t("invite")}</span>
        <span>{t("credit")}</span>
      </PageFooter>
    </main>
  );
}
