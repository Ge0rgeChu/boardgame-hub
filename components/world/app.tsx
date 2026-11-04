"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Globe2,
  LoaderCircle,
  RotateCcw,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import { PLAYER_COLORS, TOKENS } from "@/lib/world/data";
import { startRoomPolling } from "@/lib/room-poll";
import type { View, Action } from "@/lib/world/game";
import WorldTable from "./table";
import WorldTutorial from "./tutorial";
import WorldManual from "./manual";
import { TokenIcon } from "./board";
import { Modal } from "../game-panels";
import { PrintArt } from "../print-art";
export default function WorldApp({ onExit }: { onExit: () => void }) {
  const [g, setG] = useState<View | null>(null),
    [modal, setModal] = useState(""),
    [tutorial, setTutorial] = useState(false),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [capacity, setCapacity] = useState(4),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [online, setOnline] = useState(true),
    [last, setLast] = useState(""),
    [loading, setLoading] = useState(true);
  const alive = useRef(true),
    ref = useRef<View | null>(null),
    locked = useRef(false),
    room = useRef("");
  function update(next: View) {
    if (!alive.current) return;
    if (ref.current?.code === next.code && ref.current.revision > next.revision) return;
    ref.current = next;
    room.current = next.code;
    setG(next);
    setLast(next.code);
    try {
      localStorage.setItem("world-last-room", next.code);
    } catch {}
    const u = new URL(location.href);
    u.searchParams.set("game", "world");
    u.searchParams.set("room", next.code);
    history.replaceState(null, "", u);
  }
  async function load(c: string, initial = false) {
    try {
      const res = await fetch(`/api/world?code=${encodeURIComponent(c)}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
        data = (await res.json()) as { game: View; error: string; left?: boolean };
      if (res.ok) {
        update(data.game);
        setOnline(true);
        setModal("");
        return true;
      }
      if (initial) {
        setCode(c);
        setModal("join");
        if (res.status !== 401) setError(data.error);
      } else toast.error(data.error);
      return false;
    } catch {
      setOnline(false);
      if (initial) {
        setCode(c);
        setModal("join");
        setError("暂时连不上棋桌，请稍后重试。");
      }
      return false;
    }
  }
  useEffect(() => {
    alive.current = true;
    try {
      setName(localStorage.getItem("isle-name") || "");
      setLast(localStorage.getItem("world-last-room") || "");
    } catch {}
    const c = new URL(location.href).searchParams.get("room");
    if (c?.startsWith("W") && c.length === 9)
      void load(c, true).finally(() => alive.current && setLoading(false));
    else setLoading(false);
    return () => {
      alive.current = false;
      room.current = "";
    };
  }, []);
  useEffect(() => {
    const c = g?.code;
    if (!c) return;
    let stopped = false;
    const stop = startRoomPolling(
      async (signal) => {
        try {
          const r = await fetch(`/api/world?code=${c}&since=${ref.current?.revision ?? -1}`, {
            cache: "no-store",
            signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
          });
          if (stopped) return;
          if (r.status === 204) {
            setOnline(true);
            return true;
          } else {
            const data = (await r.json()) as { game: View; error: string };
            if (stopped || room.current !== c) return;
            if (r.ok) {
              if (room.current === c) update(data.game);
              setOnline(true);
              return true;
            } else setOnline(false);
          }
        } catch {
          if (!stopped) setOnline(false);
        }
      },
      { interval: 1000, onOffline: () => setOnline(false) },
    );
    return () => {
      stopped = true;
      stop();
    };
  }, [g?.code]);
  async function post(body: unknown) {
    const res = await fetch("/api/world", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      }),
      data = (await res.json()) as { game: View; error: string; left?: boolean };
    if (data.game) update(data.game);
    if (!res.ok) throw Error(data.error || "操作未完成，请重试。");
    setOnline(true);
    return data;
  }
  function home() {
    window.scrollTo(0, 0);
    setG(null);
    ref.current = null;
    room.current = "";
    setTutorial(false);
    setModal("");
    setError("");
    const u = new URL(location.href);
    u.searchParams.delete("room");
    history.replaceState(null, "", u);
  }
  async function send(a: Action) {
    const current = ref.current;
    if (!current || locked.current) return false;
    locked.current = true;
    setBusy(true);
    try {
      const data = await post({
        operation: "action",
        code: current.code,
        revision: current.revision,
        requestId: crypto.randomUUID(),
        action: a,
      });
      if (data.left) {
        home();
        setLast("");
        try {
          localStorage.removeItem("world-last-room");
        } catch {}
      }
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "操作失败");
      void load(current.code);
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function enter(operation: "create" | "join") {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await post({ operation, name, capacity, code });
      try {
        localStorage.setItem("isle-name", name);
      } catch {}
      setModal("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "暂时无法加入");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function invite() {
    const u = new URL(location.href);
    u.searchParams.set("game", "world");
    u.searchParams.set("room", g!.code);
    try {
      await navigator.clipboard.writeText(u.toString());
      toast.success("邀请链接已复制，发给朋友即可加入。");
    } catch {
      toast("房间码：" + g!.code);
    }
  }
  return (
    <main className={`world-app ${g || tutorial ? "at-table" : "at-entry"}`}>
      <header className="world-header game-header">
        <button className="world-brand game-brand" onClick={home}>
          <Globe2 size={27} />
          <strong>大富翁</strong>
          <span>世界巡游</span>
        </button>
        <div className="game-actions">
          {g && (
            <span className={`world-connection ${online ? "" : "offline"}`}>
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}
              <small>{online ? "已连接" : "重连中"}</small>
            </span>
          )}
          <button aria-label="玩法手册" onClick={() => setModal("manual")}>
            <BookOpen size={16} />
            <span>玩法手册</span>
          </button>
          <button aria-label="桌游大厅" onClick={onExit}>
            <ArrowLeft size={16} />
            <span>桌游大厅</span>
          </button>
        </div>
      </header>
      {loading ? (
        <div className="loading-room">
          <LoaderCircle className="spinner" />
          <p>正在返回房间…</p>
        </div>
      ) : tutorial ? (
        <WorldTutorial onExit={home} />
      ) : g ? (
        g.phase === "lobby" ? (
          <section className="world-lobby">
            <div className="world-lobby-panel">
              <h1>等待开局</h1>
              <p>
                {g.capacity === 2 ? "2" : `2–${g.capacity}`} 人棋桌 · 世界巡游 ·{" "}
                {g.j?.version === 2 ? "机会与命运" : g.j ? "旧道具规则" : "经典规则"}
              </p>
              <button className="world-invite" onClick={invite}>
                <small>邀请朋友 · 点击复制链接</small>
                <strong>
                  {g.code}
                  <Copy size={20} />
                </strong>
              </button>
              <div className="world-seats">
                {Array.from({ length: g.capacity }, (_, i) => {
                  const p = g.players[i];
                  return (
                    <div
                      key={i}
                      style={
                        { "--piece": p ? PLAYER_COLORS[p.color] : "#637773" } as React.CSSProperties
                      }
                    >
                      {p ? <TokenIcon token={p.token} /> : <Users size={20} />}
                      <strong>
                        {p ? p.name : "等待朋友入座"}
                        {p?.id === g.host && <small>房主</small>}
                      </strong>
                      <span>
                        {p?.ready ? (
                          <>
                            <Check size={15} />
                            已准备
                          </>
                        ) : p ? (
                          "未准备"
                        ) : (
                          "空位"
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
              <label className="world-field">选择棋子</label>
              <div className="world-token-picker">
                {TOKENS.map((t, i) => (
                  <button
                    key={t}
                    className={g.players[g.self].token === i ? "selected" : ""}
                    disabled={busy || g.players.some((p, j) => j !== g.self && p.token === i)}
                    onClick={() => void send({ type: "token", token: i })}
                  >
                    <TokenIcon token={i} />
                    <span>{t}</span>
                  </button>
                ))}
              </div>
              <div className="world-lobby-actions">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void send({ type: "ready" })}
                >
                  {g.players[g.self].ready ? "取消准备" : "我准备好了"}
                  <Check size={17} />
                </button>
                {g.host === g.players[g.self].id && (
                  <button
                    className="secondary"
                    disabled={busy || g.players.length < 2 || !g.players.every((p) => p.ready)}
                    onClick={() => void send({ type: "start" })}
                  >
                    开始游戏
                  </button>
                )}
              </div>
              <button
                className="text-button"
                disabled={busy}
                onClick={() => void send({ type: "leave" })}
              >
                离开等待房间
              </button>
              <p className="small-note">
                每位朋友请使用自己的浏览器。对局开始后座位保留，刷新可继续。
              </p>
            </div>
            <div className="world-lobby-art">
              <PrintArt
                art="world"
                alt="港城街角的版画插图"
                sizes="(max-width: 820px) 1px, (max-width: 1400px) calc(81vw - 440px), 690px"
                loading="lazy"
              />
              <span>世界巡游 · 等待房间</span>
            </div>
          </section>
        ) : (
          <>
            <div className="world-room-heading">
              <span>世界巡游 · 好友棋桌</span>
              <button onClick={invite}>
                <Copy size={13} />
                {g.code}
              </button>
            </div>
            <WorldTable g={g} send={send} busy={busy} />
          </>
        )
      ) : (
        <section className="world-welcome">
          <div className="world-welcome-art">
            <PrintArt
              art="world"
              alt="世界巡游的港城街角版画"
              sizes="(max-width: 650px) calc(100vw - 40px), (max-width: 900px) calc((100vw - 88px) / 2), (max-width: 1256px) calc(56.4vw - 31.6px), 677px"
              fetchPriority="high"
              loading="eager"
            />
          </div>
          <div className="world-welcome-copy">
            <span className="world-eyebrow">世界巡游 · 2–6 人</span>
            <h1>大富翁</h1>
            <p>掷骰巡游，买地收租。翻开机会与命运，留一张道具应对意外。</p>
            <div className="world-welcome-buttons">
              <button
                className="primary"
                onClick={() => {
                  setError("");
                  setModal("create");
                }}
              >
                <Users size={18} />
                创建房间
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
              <button className="world-learn" onClick={() => setTutorial(true)}>
                <BookOpen size={20} />
                <span>
                  新手教学<b>和两位模拟玩家练习完整对局</b>
                </span>
              </button>
              {last && (
                <button className="resume-button" onClick={() => void load(last, true)}>
                  <RotateCcw size={14} />
                  回到上次棋桌<span>{last}</span>
                </button>
              )}
            </div>
            <div className="world-facts">
              <span>2–6 位朋友</span>
              <i />
              <span>48 张事件 · 8 种普通道具</span>
            </div>
          </div>
        </section>
      )}
      {g && !online && (
        <div className="connection-notice" role="status">
          连接中断，正在恢复。对局已保存在服务器。
        </div>
      )}
      <Modal
        open={modal === "create" || modal === "join"}
        onClose={() => setModal("")}
        title={modal === "create" ? "创建房间" : "加入房间"}
        description={
          modal === "create"
            ? "选好座位数，创建房间后分享邀请链接。"
            : "输入朋友发来的 W 开头 9 位房间码。"
        }
      >
        <form
          className="entry-form"
          onSubmit={(e) => {
            e.preventDefault();
            void enter(modal === "create" ? "create" : "join");
          }}
        >
          <label htmlFor="world-name">你的昵称</label>
          <input
            id="world-name"
            autoComplete="nickname"
            maxLength={16}
            required
            placeholder="输入昵称"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {modal === "create" ? (
            <>
              <label htmlFor="world-capacity">房间人数</label>
              <select
                id="world-capacity"
                className="world-select"
                value={capacity}
                onChange={(e) => setCapacity(+e.target.value)}
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} 人桌
                  </option>
                ))}
              </select>
              <p className="small-note">
                每人以 1500
                现金开局，不发道具。机会与命运中可抽到普通道具，没有超级牌。有人破产，或地产全部售出后完成十轮，即按资产结算。
              </p>
            </>
          ) : (
            <>
              <label htmlFor="world-code">房间码</label>
              <input
                id="world-code"
                className="code-input"
                maxLength={14}
                required
                value={code}
                placeholder="WABCD2345"
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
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
              (modal === "join" && !/^W[A-HJ-NP-Z2-9]{8}$/.test(code.replace(/\s|-/g, "")))
            }
          >
            {busy ? "正在准备…" : modal === "create" ? "创建房间" : "加入房间"}
          </button>
        </form>
      </Modal>
      <Modal
        open={modal === "manual"}
        onClose={() => setModal("")}
        title="世界巡游 · 玩家手册"
        description="查看当前版本规则、全部卡牌和地契价格。"
        wide
        className="manual-dialog world-manual-dialog"
      >
        <WorldManual classic={!!g && !g.j} legacy={g?.j?.version === 1} />
      </Modal>
      <Toaster position="top-center" theme="dark" richColors closeButton />
      <footer className="world-footer game-footer">
        <span>创建房间后，把邀请链接发给朋友。</span>
        <button onClick={() => setModal("manual")}>规则参考 Monopoly · 非官方改编</button>
      </footer>
    </main>
  );
}
