"use client";
import { useEffect, useRef, useState, useMemo } from "react";
import {
  BookOpen,
  Copy,
  Users,
  Shield,
  ArrowLeft,
  LogOut,
  RotateCcw,
  Wifi,
  WifiOff,
  LoaderCircle,
} from "lucide-react";
import { Toaster, toast } from "sonner";
import {
  ROLES,
  roleDeck,
  apply,
  project,
  type Role,
  type View,
  type Action,
} from "@/lib/avalon/game";
import { training } from "@/lib/avalon/tutorial";
import { Table, Manual } from "./table";
import { Modal } from "../game-panels";
import { PrintArt } from "../print-art";
import { SoundToggle } from "../sound-toggle";
import { playTableCue } from "@/lib/audio-tones";
type Reply = { game?: View; error?: string; left?: boolean };
const choices: Role[] = ["percival", "morgana", "mordred", "oberon"];
function inviteUrl(code: string) {
  const u = new URL(location.href);
  u.searchParams.set("game", "avalon");
  u.searchParams.set("room", code);
  return u.toString();
}
async function copyInvite(code: string) {
  try {
    await navigator.clipboard.writeText(inviteUrl(code));
    toast.success("邀请链接已复制");
  } catch {
    toast.error("复制失败，请使用房间码：" + code);
  }
}
export default function Avalon({ onExit }: { onExit: () => void }) {
  const [g, setG] = useState<View | null>(null),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [capacity, setCapacity] = useState(5),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [manual, setManual] = useState(false),
    [sound, setSound] = useState(true),
    [online, setOnline] = useState(true),
    [tutorial, setTutorial] = useState(false);
  const [entry, setEntry] = useState<"" | "create" | "join">(""),
    [last, setLast] = useState(""),
    [loading, setLoading] = useState(true),
    [leaving, setLeaving] = useState(false);
  const current = useRef<View | null>(null),
    working = useRef(false),
    ctx = useRef<AudioContext | null>(null),
    cue = useRef(""),
    epoch = useRef(0);
  const accept = (v: View) => {
    if (current.current?.code === v.code && current.current.revision > v.revision) return;
    current.current = v;
    setG(v);
    setLast(v.code);
    localStorage.setItem("avalon-room", v.code);
    history.replaceState(null, "", inviteUrl(v.code));
  };
  function home() {
    epoch.current++;
    current.current = null;
    setG(null);
    setTutorial(false);
    setEntry("");
    setLeaving(false);
    setError("");
    cue.current = "";
    const u = new URL(location.href);
    u.searchParams.delete("room");
    history.replaceState(null, "", u);
    window.scrollTo(0, 0);
  }
  async function load(room: string, token = epoch.current) {
    setLoading(true);
    setError("");
    setCode(room);
    try {
      const r = await fetch("/api/avalon?code=" + encodeURIComponent(room), {
          signal: AbortSignal.timeout(10000),
        }),
        d = (await r.json()) as Reply;
      if (token !== epoch.current) return;
      if (r.ok && d.game) {
        accept(d.game);
        setOnline(true);
        setEntry("");
      } else {
        setEntry("join");
        if (r.status !== 401) setError(d.error || "无法恢复房间。");
        if (
          localStorage.getItem("avalon-room") === room &&
          (r.status === 401 || r.status === 404)
        ) {
          localStorage.removeItem("avalon-room");
          setLast("");
        }
      }
    } catch {
      if (token === epoch.current) {
        setOnline(false);
        setEntry("join");
        setError("暂时连不上棋桌，请稍后重试。");
      }
    } finally {
      if (token === epoch.current) setLoading(false);
    }
  }
  useEffect(() => {
    setName(localStorage.getItem("avalon-name") || localStorage.getItem("isle-name") || "");
    setSound(localStorage.getItem("avalon-sound") !== "off");
    setLast(localStorage.getItem("avalon-room") || "");
    const room = new URL(location.href).searchParams.get("room");
    if (room?.startsWith("A")) void load(room);
    else setLoading(false);
    return () => {
      epoch.current++;
    };
  }, []);
  useEffect(() => {
    if (!g || tutorial) return;
    let live = true;
    const token = epoch.current,
      room = g.code,
      controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const v = current.current;
      if (!v || v.code !== room) return;
      try {
        const r = await fetch(`/api/avalon?code=${room}&since=${v.revision}`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!live || token !== epoch.current || current.current?.code !== room) return;
        if (r.status === 204) {
          setOnline(true);
          return;
        }
        const d = (await r.json()) as Reply;
        if (!live || token !== epoch.current || current.current?.code !== room) return;
        if (r.ok && d.game) {
          accept(d.game);
          setOnline(true);
        } else if (r.status === 401 || r.status === 404) {
          home();
          localStorage.removeItem("avalon-room");
          setLast("");
          setCode(room);
          setEntry("join");
          setError(d.error || "请重新加入房间。");
        } else setOnline(false);
      } catch {
        if (live && token === epoch.current) setOnline(false);
      } finally {
        if (live && token === epoch.current)
          timer = setTimeout(poll, document.hidden ? 5000 : 1300);
      }
    };
    timer = setTimeout(poll, 1300);
    return () => {
      live = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [g?.code, tutorial]);
  function unlock() {
    if (!ctx.current) ctx.current = new AudioContext();
    if (ctx.current.state === "suspended") void ctx.current.resume();
  }
  const needed =
    g &&
    ((g.phase === "reveal" && !g.ack.includes(g.self)) ||
      (g.phase === "team" && g.leader === g.self) ||
      ((g.phase === "discussion" || g.phase === "team-discussion") &&
        g.speech?.order[g.speech.index] === g.self) ||
      (g.phase === "vote" && !g.submitted.includes(g.self)) ||
      (g.phase === "quest" && g.team.includes(g.self) && !g.submitted.includes(g.self)) ||
      (["vote-result", "quest-result"].includes(g.phase) && g.leader === g.self) ||
      (g.phase === "assassinate" && g.assassin === g.self));
  useEffect(() => {
    if (!g || g.phase === "lobby") return;
    const key = `${g.code}/${g.phase}/${g.quests.length}/${g.history.length}/${g.speech?.index ?? -1}/${!!needed}`;
    if (cue.current === key) return;
    cue.current = key;
    const play = () => {
      if (sound && ctx.current?.state === "running")
        playTableCue(ctx.current, needed ? "attention" : "turn");
    };
    play();
    if (needed) {
      const t = setTimeout(play, 12000);
      return () => clearTimeout(t);
    }
  }, [g?.phase, g?.quests.length, g?.history.length, g?.speech?.index, needed, sound]);
  async function request(body: Record<string, unknown>) {
    if (working.current) return false;
    working.current = true;
    setBusy(true);
    setError("");
    unlock();
    const token = epoch.current;
    try {
      let r: Response, d: Reply;
      const before = current.current;
      for (let attempt = 0; ; attempt++) {
        r = await fetch("/api/avalon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        });
        d = (await r.json()) as Reply;
        if (token !== epoch.current) return false;
        const action = body.action as Action | undefined,
          v = d.game;
        if (
          r.status !== 409 ||
          attempt >= 11 ||
          !v ||
          !before ||
          !action ||
          !["ack", "vote", "quest"].includes(action.type) ||
          v.phase !== before.phase ||
          v.history.length !== before.history.length ||
          v.quests.length !== before.quests.length ||
          v.submitted.includes(v.self)
        )
          break;
        body = { ...body, revision: v.revision };
      }
      if (d.game) accept(d.game);
      if (!r.ok) throw Error(d.error || "操作未完成，请重试。");
      setOnline(true);
      if (d.left) {
        home();
        setLast("");
        setCode("");
        localStorage.removeItem("avalon-room");
      } else if (d.game) {
        localStorage.setItem("avalon-name", name);
        setEntry("");
      }
      return true;
    } catch (e) {
      if (token === epoch.current) {
        const message =
          e instanceof Error && e.name !== "TimeoutError"
            ? e.message
            : "连接中断。请重试，已提交的选择会在同步后显示。";
        setError(message);
        if (!entry) toast.error(message);
      }
      return false;
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  const send = (a: Action) =>
    request({
      operation: "action",
      code: g!.code,
      revision: g!.revision,
      requestId: crypto.randomUUID(),
      action: a,
    });
  const openEntry = (mode: "create" | "join") => {
    setError("");
    setEntry(mode);
  };
  return (
    <main className={`av-app ${g || tutorial ? "at-table" : "at-entry"}`} onPointerDown={unlock}>
      <header className="av-header game-header">
        <button
          className="av-brand game-brand"
          aria-label="返回阿瓦隆首页"
          disabled={busy || loading}
          onClick={home}
        >
          <Shield size={27} />
          <strong>阿瓦隆</strong>
          <span>圆桌密议</span>
        </button>
        <div className="av-header-actions top-actions game-actions">
          {g && (
            <span className={"av-connection" + (!online ? " offline" : "")}>
              {online ? <Wifi size={15} /> : <WifiOff size={15} />}
              <span>{online ? "已连接" : "重连中"}</span>
            </span>
          )}
          <button onClick={() => setManual(true)}>
            <BookOpen size={17} />
            <span>玩法手册</span>
          </button>
          <button
            disabled={busy || loading}
            onClick={() => {
              home();
              onExit();
            }}
          >
            <ArrowLeft size={16} />
            <span>桌游大厅</span>
          </button>
          <SoundToggle
            enabled={sound}
            onChange={(v) => {
              setSound(v);
              localStorage.setItem("avalon-sound", v ? "on" : "off");
              unlock();
              if (v && ctx.current) playTableCue(ctx.current, "own");
            }}
          />
        </div>
      </header>
      {loading ? (
        <div className="loading-room">
          <LoaderCircle className="spinner" />
          <p>正在返回房间…</p>
        </div>
      ) : tutorial ? (
        <Tutorial onExit={home} />
      ) : (
        <>
          {error && !entry && (
            <div className="av-error" role="alert">
              {error}
              <button onClick={() => setError("")}>收起</button>
            </div>
          )}
          {g && !online && (
            <p className="av-error" role="status">
              连接暂时中断，正在重连。请先保留此页面。
            </p>
          )}
          {!g ? (
            <>
              <section className="av-welcome">
                <div className="av-welcome-copy">
                  <span className="av-eyebrow">圆桌密议 · 5–10 人</span>
                  <h1>阿瓦隆</h1>
                  <p>组队、表决、执行任务。通过讨论与公开记录，判断谁值得信任。</p>
                  <div className="av-welcome-buttons">
                    <button className="primary" onClick={() => openEntry("create")}>
                      <Users size={18} />
                      创建房间
                    </button>
                    <button className="secondary" onClick={() => openEntry("join")}>
                      使用房间码加入
                    </button>
                    <button className="av-learn" onClick={() => setTutorial(true)}>
                      <BookOpen size={20} />
                      <span>
                        新手教学<small>在实际棋桌上练习身份、发言与投票</small>
                      </span>
                    </button>
                    {last && (
                      <button className="av-resume" onClick={() => void load(last)}>
                        <RotateCcw size={16} />
                        回到上次棋桌<span>{last}</span>
                      </button>
                    )}
                  </div>
                  <p className="av-entry-note">无需注册 · 语音请使用你们自己的通话工具</p>
                </div>
                <figure className="av-welcome-print">
                  <div className="av-print-mat">
                    <PrintArt
                      className="av-welcome-art"
                      art="avalon"
                      alt="烛光下的古老圆桌与湖畔城堡"
                      sizes="(max-width: 650px) calc(100vw - 58px), (max-width: 850px) calc((100vw - 124px) / 2), (max-width: 1256px) calc(56.4vw - 57.6px), 651px"
                      fetchPriority="high"
                      loading="eager"
                    />
                  </div>
                  <figcaption>
                    <span>AVALON · THE ROUND TABLE</span>
                    <span>湖畔城堡 · 圆桌密议</span>
                  </figcaption>
                </figure>
              </section>
              <footer className="game-footer">
                <span>创建房间后，把邀请链接发给朋友。</span>
                <button onClick={() => setManual(true)}>
                  规则参考 The Resistance: Avalon · 非官方改编
                </button>
              </footer>
            </>
          ) : (
            <>
              <div className="av-roomline">
                <button onClick={() => void copyInvite(g.code)}>
                  <Copy size={16} />
                  房间 {g.code} · 复制邀请
                </button>
                <button disabled={busy} onClick={() => setLeaving(true)}>
                  <LogOut size={16} />
                  {g.phase === "lobby" ? "离开房间" : "离开棋桌"}
                </button>
              </div>
              {g.phase === "lobby" ? (
                <Lobby g={g} send={send} busy={busy} />
              ) : (
                <Table g={g} send={send} busy={busy} />
              )}
            </>
          )}
        </>
      )}
      <Modal
        open={!!entry}
        onClose={() => {
          setEntry("");
          setError("");
        }}
        locked={busy}
        title={entry === "create" ? "创建阿瓦隆房间" : "加入阿瓦隆房间"}
        className="av-entry-dialog"
      >
        <form
          className="av-entry-form"
          onSubmit={(e) => {
            e.preventDefault();
            void request({ operation: entry, name, capacity, code });
          }}
        >
          <label>
            你的昵称
            <input
              autoFocus
              maxLength={16}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="朋友们怎么称呼你"
              disabled={busy}
            />
          </label>
          {entry === "create" ? (
            <label>
              新房间人数
              <select
                disabled={busy}
                value={capacity}
                onChange={(e) => setCapacity(+e.target.value)}
              >
                {[5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} 人
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label>
              房间码
              <input
                disabled={busy}
                maxLength={12}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s|-/g, ""))}
                placeholder="A 开头的 9 位房间码"
              />
            </label>
          )}
          {error && (
            <p className="av-form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="primary"
            disabled={
              busy || !name.trim() || (entry === "join" && !/^A[A-HJ-NP-Z2-9]{8}$/.test(code))
            }
          >
            {busy ? "正在连接…" : entry === "create" ? "创建房间" : "加入房间"}
          </button>
        </form>
      </Modal>
      <Modal
        open={leaving && !!g}
        onClose={() => setLeaving(false)}
        locked={busy}
        title={g?.phase === "lobby" ? "离开等待房间？" : "离开棋桌？"}
        description={
          g?.phase === "lobby"
            ? "离开后释放你的座位；如果你是房主，将由下一位玩家接任。"
            : g?.phase === "finished"
              ? "返回阿瓦隆首页，仍可回到上次棋桌查看结果。"
              : "你的座位和身份会保留，可以从首页回到上次棋桌。轮到你时，朋友仍需要等待你操作。"
        }
        className="av-leave-dialog"
      >
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            if (g?.phase === "lobby") void send({ type: "leave" });
            else home();
          }}
        >
          确认离开
        </button>
        <button className="secondary" disabled={busy} onClick={() => setLeaving(false)}>
          留在房间
        </button>
      </Modal>
      <Manual open={manual} close={() => setManual(false)} />
      <Toaster position="top-center" richColors />
    </main>
  );
}
function Lobby({
  g,
  send,
  busy,
}: {
  g: View;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
}) {
  const host = g.players[g.self].id === g.host,
    [options, setOptions] = useState(g.options),
    [seconds, setSeconds] = useState(g.discussionSeconds);
  useEffect(() => {
    setOptions(g.options);
    setSeconds(g.discussionSeconds);
  }, [g.options.join(","), g.discussionSeconds]);
  const dirty = options.join(",") !== g.options.join(",") || seconds !== g.discussionSeconds;
  let invalid = "";
  try {
    roleDeck(g.capacity, options);
  } catch (e) {
    invalid = (e as Error).message;
  }
  return (
    <section className="av-lobby">
      <div>
        <small>房间 {g.code}</small>
        <h2>等待朋友入座</h2>
        <p className="av-fine">开局随机排列座位，入房顺序不决定队长和发言顺序。</p>
        <button className="secondary" onClick={() => void copyInvite(g.code)}>
          <Copy size={17} />
          复制邀请链接
        </button>
        <div className="av-lobby-seats">
          {g.players.map((p, i) => (
            <div key={p.id}>
              <span>{i + 1}</span>
              <strong>{p.name}</strong>
              <small>{p.id === g.host ? "房主" : p.ready ? "已准备" : "未准备"}</small>
              {host && p.id !== g.host && (
                <button disabled={busy} onClick={() => send({ type: "kick", playerId: p.id })}>
                  移除
                </button>
              )}
            </div>
          ))}
          {g.players.length < g.capacity && <p>还差 {g.capacity - g.players.length} 位朋友。</p>}
        </div>
        {host ? (
          <button
            className="primary"
            disabled={
              busy ||
              dirty ||
              g.players.length !== g.capacity ||
              !g.players.every((p) => p.id === g.host || p.ready)
            }
            onClick={() => send({ type: "start" })}
          >
            开始游戏
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy}
            onClick={() => send({ type: "ready", ready: !g.players[g.self].ready })}
          >
            {g.players[g.self].ready ? "取消准备" : "我准备好了"}
          </button>
        )}
      </div>
      <div className="av-settings">
        <h3>本局配置 · {g.capacity} 人</h3>
        <p>梅林、刺客固定加入；剩余名额补普通角色。</p>
        {choices.map((r) => (
          <label key={r}>
            <input
              type="checkbox"
              disabled={!host || busy}
              checked={options.includes(r)}
              onChange={(e) =>
                setOptions(e.target.checked ? [...options, r] : options.filter((x) => x !== r))
              }
            />
            <strong>{ROLES[r].name}</strong>
            <span>{ROLES[r].text}</span>
          </label>
        ))}
        <label>
          每人发言提示时长
          <select
            disabled={!host || busy}
            value={seconds}
            onChange={(e) => setSeconds(+e.target.value)}
          >
            {[0, 60, 120, 180, 300, 600].map((n) => (
              <option key={n} value={n}>
                {n ? n + " 秒" : "不限时"}
              </option>
            ))}
          </select>
        </label>
        <p className="av-fine">
          仅作提醒，由本人结束发言，不会自动交接、投票或出牌。设置更改后，朋友需要重新准备。
        </p>
        {invalid && <p role="alert">{invalid}</p>}
        {host && dirty && (
          <>
            <p>设置尚未保存；保存后所有朋友同步看到。</p>
            <button
              className="primary"
              disabled={busy || !!invalid}
              onClick={() => send({ type: "configure", options, seconds })}
            >
              保存本局设置
            </button>
          </>
        )}
        <div className="av-config-summary">
          已生效：
          {roleDeck(g.capacity, g.options)
            .map((r) => ROLES[r].name)
            .join("、")}
          。每人发言提示：{g.discussionSeconds ? g.discussionSeconds + " 秒" : "不限时"}。
        </div>
      </div>
    </section>
  );
}
function savedLesson() {
  const n = Number(localStorage.getItem("avalon-guide") || 0),
    version = localStorage.getItem("avalon-guide-version");
  if (!Number.isInteger(n) || n < 0) return 0;
  if (version === "4") return n < 23 ? n : 0;
  let old = n;
  if (version !== "3") {
    old = version === "2" ? n : n + (n >= 2 ? 1 : 0) + (n >= 7 ? 1 : 0);
    if (old > 22) return 0;
    old += +(old >= 1) + +(old >= 7);
  }
  if (old > 24) return 0;
  return old - (old >= 4 ? 1 : 0) - (old >= 11 ? 1 : 0);
}
function Tutorial({ onExit }: { onExit: () => void }) {
  const scenes = useMemo(training, []),
    [index, setIndex] = useState(() => savedLesson()),
    [step, setStep] = useState(0),
    [state, setState] = useState(() => structuredClone(scenes[savedLesson()].g));
  const scene = scenes[index],
    expected = scene.moves[step],
    done = step >= scene.moves.length;
  const nextScene = (i: number) => {
    setIndex(i);
    setStep(0);
    setState(structuredClone(scenes[i].g));
    localStorage.setItem("avalon-guide", String(i));
    localStorage.setItem("avalon-guide-version", "4");
  };
  useEffect(() => {
    if (!expected || expected.who === 0) return;
    const t = setTimeout(() => {
      setState((g) => apply(g, g.players[expected.who].id, expected.a, () => 0.5));
      setStep((s) => s + 1);
    }, 850);
    return () => clearTimeout(t);
  }, [index, step, expected]);
  const send = async (a: Action) => {
    const e = expected?.a;
    const ok =
      expected?.who === 0 &&
      e?.type === a.type &&
      (e.choice === undefined || e.choice === a.choice) &&
      (e.target === undefined || e.target === a.target) &&
      (!e.team || [...e.team].sort().join(",") === [...(a.team ?? [])].sort().join(","));
    if (!ok) {
      toast("先完成红圈提示的本步操作。正式对局可以自由选择。");
      return false;
    }
    try {
      setState(apply(state, state.players[0].id, a, () => 0.5));
      setStep((s) => s + 1);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    }
  };
  return (
    <section className="av-tutorial">
      <div className="av-tutorial-nav">
        <label>
          练习章节
          <select value={index} onChange={(e) => nextScene(+e.target.value)}>
            {scenes.map((s, i) => (
              <option key={s.title} value={i}>
                {i + 1}. {s.title}
              </option>
            ))}
          </select>
        </label>
        <button onClick={onExit}>保存并退出</button>
      </div>
      <div className="av-lesson">
        <small>
          {index + 1} / {scenes.length} · 模拟朋友与固定局面
        </small>
        <h2>{scene.title}</h2>
        <p>{scene.text}</p>
        {scene.preset && (
          <details>
            <summary>本步教学预设</summary>
            <p>{scene.preset}</p>
          </details>
        )}
        <div>
          <button disabled={index === 0} onClick={() => nextScene(index - 1)}>
            上一步
          </button>
          <button onClick={() => nextScene(index)}>重练</button>
          <button
            className={done ? "primary guide-emphasis" : "secondary"}
            disabled={!done}
            onClick={() => (index === scenes.length - 1 ? onExit() : nextScene(index + 1))}
          >
            {done ? "下一步" : "完成当前操作后继续"}
          </button>
        </div>
      </div>
      <Table
        key={index}
        g={project(state, state.players[0].id)}
        send={send}
        busy={!!expected && expected.who !== 0}
        expected={expected?.a}
      />
    </section>
  );
}
