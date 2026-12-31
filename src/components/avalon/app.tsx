"use client";
import { withBase } from "@/lib/base-path";
import { useEffect, useRef, useState } from "react";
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
import { roleDeck, apply, project, type Role, type View, type Action } from "@/lib/avalon/game";
import { training } from "@/lib/avalon/tutorial";
import { Table, Manual } from "./table";
import { Modal } from "../isle/game-panels";
import { SoundToggle } from "../sound-toggle";
import { playTableCue } from "@/lib/audio-tones";
import { startRoomPolling } from "@/lib/room-poll";
import { PrintArt } from "../print-art";
import { LanguageToggle } from "../language-toggle";
import { avalon, type AvalonKey } from "@/lib/avalon/messages";
import { common } from "@/lib/i18n/common";
import type { Bundle, Params } from "@/lib/i18n/core";
import { useErrorText, useLang, useT } from "@/lib/i18n/react";
type Reply = { game?: View; error?: string; code?: string; params?: Params; left?: boolean };
type T = (key: AvalonKey, params?: Params) => string;
const ERRORS: readonly Bundle[] = [avalon];
const choices: Role[] = ["percival", "morgana", "mordred", "oberon"];
function inviteUrl(code: string) {
  const u = new URL(location.href);
  u.searchParams.set("game", "avalon");
  u.searchParams.set("room", code);
  return u.toString();
}
async function copyInvite(code: string, t: T) {
  try {
    await navigator.clipboard.writeText(inviteUrl(code));
    toast.success(t("avalon.invite.copied"));
  } catch {
    toast.error(t("avalon.invite.copyFailed", { code }));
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
  const t = useT(avalon),
    tc = useT(common),
    errorText = useErrorText(ERRORS),
    { lang } = useLang();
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
      const r = await fetch(withBase("/api/avalon?code=") + encodeURIComponent(room), {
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
        if (r.status !== 401) setError(errorText(d, t("avalon.err.restore")));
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
        setError(t("avalon.err.unreachable"));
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
      room = g.code;
    const stop = startRoomPolling(
      async (signal) => {
        const v = current.current;
        if (!v || v.code !== room) return;
        try {
          const r = await fetch(withBase(`/api/avalon?code=${room}&since=${v.revision}`), {
            signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
          });
          if (!live || token !== epoch.current || current.current?.code !== room) return;
          if (r.status === 204) {
            setOnline(true);
            return true;
          }
          const d = (await r.json()) as Reply;
          if (!live || token !== epoch.current || current.current?.code !== room) return;
          if (r.ok && d.game) {
            accept(d.game);
            setOnline(true);
            return true;
          } else if (r.status === 401 || r.status === 404) {
            home();
            localStorage.removeItem("avalon-room");
            setLast("");
            setCode(room);
            setEntry("join");
            setError(errorText(d, tc("api.rejoin")));
          } else setOnline(false);
        } catch {
          if (live && token === epoch.current) setOnline(false);
        }
      },
      { interval: 1300, onOffline: () => setOnline(false) },
    );
    return () => {
      live = false;
      stop();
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
        r = await fetch(withBase("/api/avalon"), {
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
      if (!r.ok) throw Error(errorText(d, t("avalon.err.incomplete")));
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
          e instanceof Error && e.name !== "TimeoutError" ? e.message : t("avalon.err.timeout");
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
          aria-label={t("avalon.home")}
          disabled={busy || loading}
          onClick={home}
        >
          <Shield size={27} />
          <strong>{t("avalon.name")}</strong>
          <span>{t("avalon.edition")}</span>
        </button>
        <div className="av-header-actions top-actions game-actions">
          {g && (
            <span className={"av-connection" + (!online ? " offline" : "")}>
              {online ? <Wifi size={15} /> : <WifiOff size={15} />}
              <span>{online ? t("avalon.online") : t("avalon.reconnecting")}</span>
            </span>
          )}
          <button onClick={() => setManual(true)}>
            <BookOpen size={17} />
            <span>{t("avalon.rules")}</span>
          </button>
          <button
            disabled={busy || loading}
            onClick={() => {
              home();
              onExit();
            }}
          >
            <ArrowLeft size={16} />
            <span>{t("avalon.hall")}</span>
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
          <LanguageToggle />
        </div>
      </header>
      {loading ? (
        <div className="loading-room">
          <LoaderCircle className="spinner" />
          <p>{t("avalon.returning")}</p>
        </div>
      ) : tutorial ? (
        <Tutorial key={lang} onExit={home} />
      ) : (
        <>
          {error && !entry && (
            <div className="av-error" role="alert">
              {error}
              <button onClick={() => setError("")}>{t("avalon.dismiss")}</button>
            </div>
          )}
          {g && !online && (
            <p className="av-error" role="status">
              {t("avalon.offline")}
            </p>
          )}
          {!g ? (
            <>
              <section className="av-welcome">
                <div className="av-welcome-copy">
                  <span className="av-eyebrow">{t("avalon.welcome.eyebrow")}</span>
                  <h1>{t("avalon.name")}</h1>
                  <p>{t("avalon.welcome.text")}</p>
                  <div className="av-welcome-buttons">
                    <button className="primary" onClick={() => openEntry("create")}>
                      <Users size={18} />
                      {t("avalon.welcome.create")}
                    </button>
                    <button className="secondary" onClick={() => openEntry("join")}>
                      {t("avalon.welcome.join")}
                    </button>
                    <button className="av-learn" onClick={() => setTutorial(true)}>
                      <BookOpen size={20} />
                      <span>
                        {t("avalon.welcome.tutorial")}
                        <small>{t("avalon.welcome.tutorialNote")}</small>
                      </span>
                    </button>
                    {last && (
                      <button className="av-resume" onClick={() => void load(last)}>
                        <RotateCcw size={16} />
                        {t("avalon.welcome.resume")}
                        <span>{last}</span>
                      </button>
                    )}
                  </div>
                  <p className="av-entry-note">{t("avalon.welcome.note")}</p>
                </div>
                <figure className="av-welcome-print">
                  <div className="av-print-mat">
                    <PrintArt
                      className="av-welcome-art"
                      art="avalon"
                      alt={t("avalon.welcome.alt")}
                      sizes="(max-width: 650px) calc(100vw - 58px), (max-width: 850px) calc((100vw - 124px) / 2), (max-width: 1256px) calc(56.4vw - 57.6px), 651px"
                      fetchPriority="high"
                      loading="eager"
                    />
                  </div>
                  <figcaption>
                    <span>AVALON · THE ROUND TABLE</span>
                    <span>{t("avalon.welcome.caption")}</span>
                  </figcaption>
                </figure>
              </section>
              <footer className="game-footer">
                <span>{t("avalon.footer.invite")}</span>
                <button onClick={() => setManual(true)}>{t("avalon.footer.rules")}</button>
              </footer>
            </>
          ) : (
            <>
              <div className="av-roomline">
                <button onClick={() => void copyInvite(g.code, t)}>
                  <Copy size={16} />
                  {t("avalon.room.copy", { code: g.code })}
                </button>
                <button disabled={busy} onClick={() => setLeaving(true)}>
                  <LogOut size={16} />
                  {g.phase === "lobby" ? t("avalon.leave.room") : t("avalon.leave.table")}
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
        title={entry === "create" ? t("avalon.entry.createTitle") : t("avalon.entry.joinTitle")}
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
            {t("avalon.entry.name")}
            <input
              autoFocus
              maxLength={16}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("avalon.entry.namePlaceholder")}
              disabled={busy}
            />
          </label>
          {entry === "create" ? (
            <label>
              {t("avalon.entry.capacity")}
              <select
                disabled={busy}
                value={capacity}
                onChange={(e) => setCapacity(+e.target.value)}
              >
                {[5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>
                    {t("avalon.entry.players", { n })}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label>
              {t("avalon.entry.code")}
              <input
                disabled={busy}
                maxLength={12}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s|-/g, ""))}
                placeholder={t("avalon.entry.codePlaceholder")}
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
            {busy
              ? t("avalon.entry.connecting")
              : entry === "create"
                ? t("avalon.entry.create")
                : t("avalon.entry.join")}
          </button>
        </form>
      </Modal>
      <Modal
        open={leaving && !!g}
        onClose={() => setLeaving(false)}
        locked={busy}
        title={g?.phase === "lobby" ? t("avalon.leave.lobbyTitle") : t("avalon.leave.tableTitle")}
        description={
          g?.phase === "lobby"
            ? t("avalon.leave.lobbyText")
            : g?.phase === "finished"
              ? t("avalon.leave.finishedText")
              : t("avalon.leave.playingText")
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
          {t("avalon.leave.confirm")}
        </button>
        <button className="secondary" disabled={busy} onClick={() => setLeaving(false)}>
          {t("avalon.leave.stay")}
        </button>
      </Modal>
      <Manual open={manual} close={() => setManual(false)} />
      <Toaster position="top-center" richColors />
    </main>
  );
}
export function Lobby({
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
    [seconds, setSeconds] = useState(g.discussionSeconds),
    t = useT(avalon),
    errorText = useErrorText(ERRORS);
  useEffect(() => {
    setOptions(g.options);
    setSeconds(g.discussionSeconds);
  }, [g.options.join(","), g.discussionSeconds]);
  const dirty = options.join(",") !== g.options.join(",") || seconds !== g.discussionSeconds;
  let invalid = "";
  try {
    roleDeck(g.capacity, options);
  } catch (e) {
    invalid = errorText(e);
  }
  const roleList = (roles: Role[]) =>
      roles.map((r) => t(`avalon.role.${r}`)).join(t("avalon.list.sep")),
    timer = (n: number) => (n ? t("avalon.lobby.seconds", { n }) : t("avalon.lobby.noLimit"));
  return (
    <section className="av-lobby">
      <div>
        <small>{t("avalon.lobby.room", { code: g.code })}</small>
        <h2>{t("avalon.lobby.title")}</h2>
        <p className="av-fine">{t("avalon.lobby.shuffle")}</p>
        <button className="secondary" onClick={() => void copyInvite(g.code, t)}>
          <Copy size={17} />
          {t("avalon.lobby.copy")}
        </button>
        <div className="av-lobby-seats">
          {g.players.map((p, i) => (
            <div key={p.id}>
              <span>{i + 1}</span>
              <strong>{p.name}</strong>
              <small>
                {p.id === g.host
                  ? t("avalon.lobby.host")
                  : p.ready
                    ? t("avalon.lobby.ready")
                    : t("avalon.lobby.notReady")}
              </small>
              {host && p.id !== g.host && (
                <button disabled={busy} onClick={() => send({ type: "kick", playerId: p.id })}>
                  {t("avalon.lobby.remove")}
                </button>
              )}
            </div>
          ))}
          {g.players.length < g.capacity && (
            <p>{t("avalon.lobby.missing", { count: g.capacity - g.players.length })}</p>
          )}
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
            {t("avalon.lobby.start")}
          </button>
        ) : (
          <button
            className="primary"
            disabled={busy}
            onClick={() => send({ type: "ready", ready: !g.players[g.self].ready })}
          >
            {g.players[g.self].ready ? t("avalon.lobby.unready") : t("avalon.lobby.imReady")}
          </button>
        )}
      </div>
      <div className="av-settings">
        <h3>{t("avalon.lobby.setup", { n: g.capacity })}</h3>
        <p>{t("avalon.lobby.fixed")}</p>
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
            <strong>{t(`avalon.role.${r}`)}</strong>
            <span>{t(`avalon.role.${r}.text`)}</span>
          </label>
        ))}
        <label>
          {t("avalon.lobby.timer")}
          <select
            disabled={!host || busy}
            value={seconds}
            onChange={(e) => setSeconds(+e.target.value)}
          >
            {[0, 60, 120, 180, 300, 600].map((n) => (
              <option key={n} value={n}>
                {timer(n)}
              </option>
            ))}
          </select>
        </label>
        <p className="av-fine">{t("avalon.lobby.timerNote")}</p>
        {invalid && <p role="alert">{invalid}</p>}
        {host && dirty && (
          <>
            <p>{t("avalon.lobby.unsaved")}</p>
            <button
              className="primary"
              disabled={busy || !!invalid}
              onClick={() => send({ type: "configure", options, seconds })}
            >
              {t("avalon.lobby.save")}
            </button>
          </>
        )}
        <div className="av-config-summary">
          {t("avalon.lobby.active", {
            roles: roleList(roleDeck(g.capacity, g.options)),
            timer: timer(g.discussionSeconds),
          })}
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
export function Tutorial({ onExit }: { onExit: () => void }) {
  const { lang } = useLang(),
    t = useT(avalon),
    errorText = useErrorText(ERRORS),
    [scenes] = useState(() => training(lang)),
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
      toast(t("avalon.tutorial.follow"));
      return false;
    }
    try {
      setState(apply(state, state.players[0].id, a, () => 0.5));
      setStep((s) => s + 1);
      return true;
    } catch (e) {
      toast.error(errorText(e));
      return false;
    }
  };
  return (
    <section className="av-tutorial">
      <div className="av-tutorial-nav">
        <label>
          {t("avalon.tutorial.chapter")}
          <select value={index} onChange={(e) => nextScene(+e.target.value)}>
            {scenes.map((s, i) => (
              <option key={s.title} value={i}>
                {i + 1}. {s.title}
              </option>
            ))}
          </select>
        </label>
        <button onClick={onExit}>{t("avalon.tutorial.saveExit")}</button>
      </div>
      <div className="av-lesson">
        <small>{t("avalon.tutorial.progress", { n: index + 1, total: scenes.length })}</small>
        <h2>{scene.title}</h2>
        <p>{scene.text}</p>
        {scene.preset && (
          <details>
            <summary>{t("avalon.tutorial.preset")}</summary>
            <p>{scene.preset}</p>
          </details>
        )}
        <div>
          <button disabled={index === 0} onClick={() => nextScene(index - 1)}>
            {t("avalon.tutorial.back")}
          </button>
          <button onClick={() => nextScene(index)}>{t("avalon.tutorial.retry")}</button>
          <button
            className={done ? "primary guide-emphasis" : "secondary"}
            disabled={!done}
            onClick={() => (index === scenes.length - 1 ? onExit() : nextScene(index + 1))}
          >
            {done ? t("avalon.tutorial.next") : t("avalon.tutorial.finishStep")}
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
