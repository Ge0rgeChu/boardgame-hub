"use client";
import { ScenarioPicker, SeaManual } from "./seafarers";
import { SEA_SCENARIOS, type SeaScenario } from "@/lib/seafarers-maps";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Users,
  BookOpen,
  Hexagon,
  ArrowLeft,
  Wifi,
  WifiOff,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SoundToggle } from "./sound-toggle";
import { ClockFields } from "./turn-clock";
import { useTableAudio } from "./table-audio";
import { validClockSettings } from "@/lib/clock-settings";
import { startRoomPolling } from "@/lib/room-poll";
import Board from "./board";
import { OceanBackdrop } from "./table-motion";
import { DEMO_BOARD } from "@/lib/board";
import { type GameView, type Action } from "@/lib/game";
import GameTable, { Lobby } from "./game-table";
import Tutorial from "./tutorial";
import SeafarersTutorial from "./seafarers-tutorial";
import { Modal, Rules } from "./game-panels";
class RoomRequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public game?: GameView,
  ) {
    super(message);
  }
}
export default function Isle({ onExit }: { onExit: () => void }) {
  const [g, setG] = useState<GameView | null>(null),
    [modal, setModal] = useState(""),
    [tutorial, setTutorial] = useState<false | "base" | "paired" | "sea">(false),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [capacity, setCapacity] = useState("4"),
    [turnSeconds, setTurnSeconds] = useState(120),
    [stepSeconds, setStepSeconds] = useState(60),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [online, setOnline] = useState(true),
    [lastRoom, setLastRoom] = useState(""),
    [sound, setSound] = useState(true),
    [loading, setLoading] = useState(true);
  const [variant, setVariant] = useState<"base" | "sea">("base"),
    [scenario, setScenario] = useState<SeaScenario>("shores"),
    [manual, setManual] = useState<"base" | "sea">("base");
  const gameRef = useRef<GameView | null>(null),
    busyRef = useRef(false),
    soundRef = useRef(true),
    roomRef = useRef("");
  function updateGame(next: GameView) {
    const current = gameRef.current;
    if (current && current.code === next.code && current.revision > next.revision) return;
    gameRef.current = next;
    roomRef.current = next.code;
    setG(next);
    setLastRoom(next.code);
    try {
      localStorage.setItem("isle-last-room", next.code);
    } catch {}
    const u = new URL(location.href);
    u.searchParams.set("room", next.code);
    history.replaceState(null, "", u);
  }
  const {
    chime,
    ready: audioReady,
    activate: activateAudio,
    observe: onAudioState,
  } = useTableAudio(sound);
  async function getRoom(room: string, initial = false) {
    try {
      const res = await fetch(`/api/game?code=${encodeURIComponent(room)}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      const data = (await res.json()) as { game: GameView; error: string; left?: boolean };
      if (res.ok) {
        updateGame(data.game);
        setOnline(true);
        setModal("");
        return true;
      }
      if (initial) {
        setCode(room);
        setModal("join");
        if (res.status !== 401) setError(data.error);
      } else toast.error(data.error);
      return false;
    } catch {
      setOnline(false);
      if (initial) {
        setCode(room);
        setModal("join");
        setError("暂时连不上棋桌，可以稍后重试。");
      }
      return false;
    }
  }
  useEffect(() => {
    let active = true;
    try {
      setName(localStorage.getItem("isle-name") || "");
      setLastRoom(localStorage.getItem("isle-last-room") || "");
      const savedSound = localStorage.getItem("isle-sound") !== "false";
      setSound(savedSound);
      soundRef.current = savedSound;
    } catch {}
    const room = new URL(location.href).searchParams.get("room");
    if (room) getRoom(room, true).finally(() => active && setLoading(false));
    else setLoading(false);
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const room = g?.code;
    if (!room) return;
    let stopped = false;
    const stop = startRoomPolling(
      async (signal) => {
        if (stopped) return;
        try {
          const res = await fetch(
            `/api/game?code=${room}&since=${gameRef.current?.revision ?? -1}`,
            {
              cache: "no-store",
              signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
            },
          );
          if (stopped) return;
          if (res.status === 204) {
            setOnline(true);
            return true;
          } else {
            const data = (await res.json()) as { game: GameView; error: string; left?: boolean };
            if (stopped || roomRef.current !== room) return;
            if (res.ok) {
              if (roomRef.current === room) updateGame(data.game);
              setOnline(true);
              return true;
            } else if (res.status === 401) {
              gameRef.current = null;
              roomRef.current = "";
              setG(null);
              setError(data.error);
              setCode(room);
              setModal("join");
              return;
            } else setOnline(false);
          }
        } catch {
          if (!stopped) setOnline(false);
        }
      },
      { interval: 1200, onOffline: () => setOnline(false) },
    );
    return () => {
      stopped = true;
      stop();
    };
  }, [g?.code]);
  async function post(body: unknown) {
    const res = await fetch("/api/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json()) as { game: GameView; error: string; left?: boolean };
    if (data.game) updateGame(data.game);
    if (!res.ok)
      throw new RoomRequestError(data.error || "操作未完成，请重试。", res.status, data.game);
    setOnline(true);
    return data;
  }
  const send = async (a: Action) => {
    const current = gameRef.current;
    if (!current || busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    const requestId = crypto.randomUUID();
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          const result = await post({
            operation: "action",
            code: current.code,
            revision: gameRef.current?.revision ?? current.revision,
            requestId,
            action: a,
          });
          if (result.left) {
            goHome();
            setLastRoom("");
            try {
              localStorage.removeItem("isle-last-room");
            } catch {}
          }
          if (!["chat", "configure-clock"].includes(a.type)) chime();
          return true;
        } catch (e) {
          // A joining/ready player may win the revision race while settings save.
          // Retry only this host configuration, using the server's refreshed lobby.
          if (
            a.type === "configure-clock" &&
            attempt < 2 &&
            e instanceof RoomRequestError &&
            e.status === 409 &&
            e.game?.code === current.code &&
            e.game.phase === "lobby"
          )
            continue;
          throw e;
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "操作未完成");
      void getRoom(current.code);
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  async function enter(operation: "create" | "join") {
    if (busyRef.current) return;
    setError("");
    busyRef.current = true;
    setBusy(true);
    try {
      await post({
        operation,
        name,
        capacity: +capacity,
        code,
        turnSeconds,
        stepSeconds,
        ...(operation === "create" && variant === "sea" ? { scenario } : {}),
      });
      try {
        localStorage.setItem("isle-name", name);
      } catch {}
      setModal("");
      chime();
    } catch (e) {
      setError(e instanceof Error ? e.message : "暂时无法进入房间");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function goHome() {
    setTutorial(false);
    setG(null);
    gameRef.current = null;
    roomRef.current = "";
    setModal("");
    setError("");
    const u = new URL(location.href);
    u.searchParams.delete("room");
    history.replaceState(null, "", u);
  }
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const context = (
      document as Document & {
        modelContext?: { registerTool: (tool: unknown, options: unknown) => unknown };
      }
    ).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    try {
      Promise.resolve(
        context.registerTool(
          {
            name: "read_isle_table",
            title: "查看当前棋桌",
            description:
              "Read your visible game state and current step. Only returns information already visible to this player.",
            inputSchema: { type: "object", properties: {}, additionalProperties: false },
            annotations: { readOnlyHint: true, untrustedContentHint: true },
            execute: (input: unknown) => {
              if (
                !input ||
                typeof input !== "object" ||
                Array.isArray(input) ||
                Object.keys(input).length
              )
                throw new Error("This read tool accepts an empty object only.");
              const v = gameRef.current;
              return v
                ? {
                    code: v.code,
                    phase: v.phase,
                    currentPlayer: v.players[v.current].name,
                    self: v.players[v.self],
                    players: v.players.map((p) => ({
                      name: p.name,
                      points: p.points,
                      resources: p.handCount,
                    })),
                    revision: v.revision,
                  }
                : { state: "home" };
            },
          },
          { signal: lifecycle.signal },
        ),
      ).catch(() => {});
    } catch {}
    return () => lifecycle.abort();
  }, []);
  return (
    <main className={`isle-app ${g || tutorial ? "in-game" : ""}`}>
      <OceanBackdrop />
      <header className="topbar game-header">
        <button
          className="wordmark logo-button game-brand"
          onClick={goHome}
          aria-label="返回卡坦岛首页"
        >
          <Hexagon size={27} />
          <strong>卡坦岛</strong>
          <span>海屿棋局</span>
        </button>
        <div className="top-actions game-actions">
          {g && (
            <span
              className={`connection ${online ? "" : "offline"}`}
              title={online ? "正在同步棋桌" : "连接中断，恢复网络后会自动重连"}
            >
              {online ? <Wifi size={15} /> : <WifiOff size={15} />}
              <span>{online ? "已连接" : "重连中"}</span>
            </span>
          )}
          <button
            aria-label="玩法手册"
            onClick={() => {
              setManual(g?.sea || tutorial === "sea" ? "sea" : "base");
              setModal("rules");
            }}
          >
            <BookOpen size={17} />
            <span>玩法手册</span>
          </button>
          <button aria-label="桌游大厅" onClick={onExit}>
            <ArrowLeft size={16} />
            <span>桌游大厅</span>
          </button>
          <SoundToggle
            enabled={sound}
            onChange={(v) => {
              setSound(v);
              soundRef.current = v;
              try {
                localStorage.setItem("isle-sound", String(v));
              } catch {}
              if (v) activateAudio(true);
            }}
          />
          {g && sound && !audioReady && (
            <button className="isle-audio-unlock" onClick={() => activateAudio()}>
              点击启用提醒音
            </button>
          )}
        </div>
      </header>
      {loading ? (
        <div className="loading-room">
          <LoaderCircle className="spinner" />
          <p>正在回到你的棋桌…</p>
        </div>
      ) : tutorial === "sea" ? (
        <SeafarersTutorial
          onExit={goHome}
          onAudioState={onAudioState}
          onCreate={(selected) => {
            goHome();
            setVariant("sea");
            setScenario(selected);
            setModal("create");
          }}
        />
      ) : tutorial ? (
        <Tutorial variant={tutorial} onExit={goHome} onAudioState={onAudioState} />
      ) : g ? (
        g.phase === "lobby" ? (
          <Lobby g={g} send={send} busy={busy} onHome={goHome} />
        ) : (
          <GameTable g={g} send={send} busy={busy} onHome={goHome} onAudioState={onAudioState} />
        )
      ) : (
        <>
          <section className="welcome">
            <div className="welcome-copy">
              <div className="eyebrow">海屿棋局 · 3–6 人</div>
              <h1>卡坦岛</h1>
              <p className="intro">收集资源、建造村庄，或扬帆驶向新的岛屿。</p>
              <div className="start-actions">
                <button
                  className="primary"
                  onClick={() => {
                    setError("");
                    setModal("create");
                  }}
                >
                  <span>
                    <Users size={19} />
                    创建房间
                  </span>
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    setError("");
                    setModal("join");
                  }}
                >
                  使用房间码加入
                </button>
                <button className="tutorial-link" onClick={() => setTutorial("base")}>
                  <BookOpen size={18} />
                  <span>
                    新手教学<b>和两位模拟玩家练习完整对局</b>
                  </span>
                </button>
                <button
                  className="tutorial-link expansion-tutorial-link"
                  onClick={() => setTutorial("paired")}
                >
                  <Users size={18} />
                  <span>
                    5–6 人扩展教学<b>适合已经会玩基础版的玩家</b>
                  </span>
                </button>
                <button
                  className="tutorial-link sea-tutorial-link"
                  onClick={() => setTutorial("sea")}
                >
                  <BookOpen size={18} />
                  <span>
                    航海家场景教学<b>已经会基础版？选一关，只学它的新规则</b>
                  </span>
                </button>
                {lastRoom && (
                  <button className="resume-button" onClick={() => getRoom(lastRoom, true)}>
                    <RotateCcw size={15} />
                    回到上次的棋桌 <span>{lastRoom}</span>
                  </button>
                )}
              </div>
              <div className="game-facts">
                <span>3–6 位朋友</span>
                <i />
                <span>基础版 · 航海家</span>
              </div>
            </div>
            <div className="island-stage">
              <div className="board-kicker">
                <span>基础版棋盘</span>
                <span>19 块地形 · 每局重新排列</span>
              </div>
              <Board
                board={DEMO_BOARD}
                robber={DEMO_BOARD.tiles.find((t) => t.resource === "desert")!.id}
              />
            </div>
          </section>
          <footer className="home-footer game-footer">
            <span>创建房间后，把邀请链接发给朋友。</span>
            <button onClick={() => setModal("rules")}>规则参考 CATAN · 非官方改编</button>
          </footer>
        </>
      )}
      {g && !online && (
        <div className="connection-notice" role="status">
          连接暂时中断，正在重连。请等待棋桌同步后再操作。
        </div>
      )}
      <Modal
        open={modal === "create" || modal === "join"}
        onClose={() => setModal("")}
        title={modal === "create" ? "创建房间" : "加入房间"}
        description={
          modal === "create" ? "输入昵称，创建一个可以分享的房间。" : "输入朋友发来的 8 位房间码。"
        }
      >
        <form
          className="entry-form"
          onSubmit={(e) => {
            e.preventDefault();
            enter(modal === "create" ? "create" : "join");
          }}
        >
          <label htmlFor="nickname">你的昵称</label>
          <input
            id="nickname"
            autoComplete="nickname"
            maxLength={16}
            placeholder="输入昵称"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          {modal === "join" ? (
            <>
              <label htmlFor="room-code">房间码</label>
              <input
                id="room-code"
                className="code-input"
                placeholder="例如 ABCD 2345"
                autoComplete="off"
                maxLength={12}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
            </>
          ) : (
            <>
              <label>选择玩法</label>
              <RadioGroup
                value={variant}
                onValueChange={(v) => setVariant(v as "base" | "sea")}
                className="capacity-options"
              >
                <label className={variant === "base" ? "chosen" : ""}>
                  <RadioGroupItem value="base" />
                  基础卡坦
                </label>
                <label className={variant === "sea" ? "chosen" : ""}>
                  <RadioGroupItem value="sea" />
                  航海家
                </label>
              </RadioGroup>
              {variant === "sea" && <ScenarioPicker value={scenario} onChange={setScenario} />}
              <label>玩家人数与回合</label>
              <RadioGroup
                value={+capacity > 4 ? "paired" : "base"}
                onValueChange={(v) => setCapacity(v === "paired" ? "6" : "4")}
                className="capacity-options"
              >
                <label className={+capacity < 5 ? "chosen" : ""}>
                  <RadioGroupItem value="base" />
                  基础版 · 3–4 人
                </label>
                <label className={+capacity > 4 ? "chosen" : ""}>
                  <RadioGroupItem value="paired" />
                  扩展版 · 5–6 人
                </label>
              </RadioGroup>
              <p className="small-note">
                {variant === "sea"
                  ? "每局选择一个场景。地图按开局人数使用对应布局，五至六人采用配对回合。"
                  : +capacity > 4
                    ? "30 块地形 · 配对回合。主回合结束后，指定朋友获得一次额外行动。至少 5 人开局；主行动与额外行动分别计时。"
                    : "19 块地形 · 经典回合。至少 3 人开局。"}
              </p>
              <label>房间人数</label>
              <RadioGroup value={capacity} onValueChange={setCapacity} className="capacity-options">
                {(+capacity > 4 ? ["5", "6"] : ["3", "4"]).map((n) => (
                  <label
                    key={n}
                    htmlFor={`capacity-${n}`}
                    className={capacity === n ? "chosen" : ""}
                  >
                    <RadioGroupItem value={n} id={`capacity-${n}`} />
                    <Users size={19} />
                    {n} 人桌
                  </label>
                ))}
              </RadioGroup>
              <ClockFields
                turn={turnSeconds}
                step={stepSeconds}
                onTurn={setTurnSeconds}
                onStep={setStepSeconds}
              />
              <div className="setup-options">
                <span>
                  <CheckMark />
                  {variant === "sea" ? "场景地图" : "随机岛屿"}
                </span>
                <span>
                  <CheckMark />
                  {+capacity > 4 ? "配对玩家规则" : "基础版规则"}
                </span>
                <span>
                  <CheckMark />
                  {variant === "sea" && scenario === "wonders"
                    ? "奇迹竞赛"
                    : variant === "sea" && scenario === "pirates"
                      ? "10 分＋要塞"
                      : `${variant === "sea" ? SEA_SCENARIOS[scenario].target : 10} 分获胜`}
                </span>
              </div>
            </>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="primary"
            disabled={
              busy ||
              !name.trim() ||
              (modal === "create" && !validClockSettings(turnSeconds, stepSeconds)) ||
              (modal === "join" && code.replace(/\s|-/g, "").length !== 8)
            }
            type="submit"
          >
            {busy ? "正在准备棋桌…" : modal === "create" ? "创建房间" : "加入房间"}
            {busy ? <LoaderCircle className="spinner" size={18} /> : null}
          </button>
          <p className="small-note">
            座位会保存在当前浏览器中。朋友请用各自设备加入；分享邀请链接不会分享你的手牌。
          </p>
        </form>
      </Modal>
      <Modal
        open={modal === "rules"}
        onClose={() => setModal("")}
        title="卡坦岛玩法手册"
        description="基础规则、发展卡与航海家场景说明。"
        wide
        className="manual-dialog"
      >
        <div className="sea-manual-tabs">
          <button className={manual === "base" ? "selected" : ""} onClick={() => setManual("base")}>
            基础版与 5–6 人
          </button>
          <button className={manual === "sea" ? "selected" : ""} onClick={() => setManual("sea")}>
            航海家
          </button>
        </div>
        {manual === "sea" ? <SeaManual /> : <Rules />}
      </Modal>
      <Toaster
        position="top-center"
        theme="dark"
        richColors
        closeButton
        toastOptions={{
          style: { background: "#23464a", color: "#f5efd9", border: "1px solid #52726b" },
        }}
      />
    </main>
  );
}
function CheckMark() {
  return <span className="check-mark">✓</span>;
}
