"use client";
import { withBase } from "@/lib/base-path";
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
import type { Bundle } from "@/lib/i18n/core";
import { useErrorText, useT } from "@/lib/i18n/react";
import { world } from "@/lib/world/messages";
import { worldCards, type WorldCardKey } from "@/lib/world/card-text";
import { worldUi } from "@/lib/world/ui";
import { LanguageToggle } from "../language-toggle";
import { startRoomPolling } from "@/lib/room-poll";
import type { View, Action } from "@/lib/world/game";
import WorldTable from "./table";
import WorldTutorial from "./tutorial";
import WorldManual from "./manual";
import { TokenIcon } from "./board";
import { Modal } from "../isle/game-panels";
import { PrintArt } from "../print-art";
const ERRORS: readonly Bundle[] = [world, worldUi];
export default function WorldApp({ onExit }: { onExit: () => void }) {
  const t = useT(worldUi),
    tc = useT(worldCards),
    errorText = useErrorText(ERRORS);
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
      const res = await fetch(withBase(`/api/world?code=${encodeURIComponent(c)}`), {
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
        if (res.status !== 401) setError(errorText(data));
      } else toast.error(errorText(data));
      return false;
    } catch {
      setOnline(false);
      if (initial) {
        setCode(c);
        setModal("join");
        setError(t("world.ui.app.cantReach"));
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
          const r = await fetch(
            withBase(`/api/world?code=${c}&since=${ref.current?.revision ?? -1}`),
            {
              cache: "no-store",
              signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
            },
          );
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
    const res = await fetch(withBase("/api/world"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      }),
      data = (await res.json()) as { game: View; error: string; left?: boolean };
    if (data.game) update(data.game);
    if (!res.ok) throw Error(errorText(data, t("world.ui.app.retry")));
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
      toast.error(e instanceof Error ? e.message : t("world.ui.app.failed"));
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
      setError(e instanceof Error ? e.message : t("world.ui.app.cantJoin"));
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
      toast.success(t("world.ui.app.linkCopied"));
    } catch {
      toast(t("world.ui.app.roomCode", { code: g!.code }));
    }
  }
  return (
    <main className={`world-app ${g || tutorial ? "at-table" : "at-entry"}`}>
      <header className="world-header game-header">
        <button className="world-brand game-brand" onClick={home}>
          <Globe2 size={27} />
          <strong>{t("world.ui.app.brand")}</strong>
          <span>{t("world.ui.app.edition")}</span>
        </button>
        <div className="game-actions">
          {g && (
            <span className={`world-connection ${online ? "" : "offline"}`}>
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}
              <small>{online ? t("world.ui.app.online") : t("world.ui.app.reconnecting")}</small>
            </span>
          )}
          <button aria-label={t("world.ui.app.manual")} onClick={() => setModal("manual")}>
            <BookOpen size={16} />
            <span>{t("world.ui.app.manual")}</span>
          </button>
          <button aria-label={t("world.ui.app.hall")} onClick={onExit}>
            <ArrowLeft size={16} />
            <span>{t("world.ui.app.hall")}</span>
          </button>
          <LanguageToggle />
        </div>
      </header>
      {loading ? (
        <div className="loading-room">
          <LoaderCircle className="spinner" />
          <p>{t("world.ui.app.returning")}</p>
        </div>
      ) : tutorial ? (
        <WorldTutorial onExit={home} />
      ) : g ? (
        g.phase === "lobby" ? (
          <section className="world-lobby">
            <div className="world-lobby-panel">
              <h1>{t("world.ui.app.waiting")}</h1>
              <p>
                {t("world.ui.app.tableSize", {
                  size: g.capacity === 2 ? "2" : `2–${g.capacity}`,
                  rules: t(
                    g.j?.version === 2
                      ? "world.ui.app.rules.balanced"
                      : g.j
                        ? "world.ui.app.rules.legacy"
                        : "world.ui.app.rules.classic",
                  ),
                })}
              </p>
              <button className="world-invite" onClick={invite}>
                <small>{t("world.ui.app.invite")}</small>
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
                        {p ? p.name : t("world.ui.app.emptySeatName")}
                        {p?.id === g.host && <small>{t("world.ui.app.host")}</small>}
                      </strong>
                      <span>
                        {p?.ready ? (
                          <>
                            <Check size={15} />
                            {t("world.ui.app.ready")}
                          </>
                        ) : p ? (
                          t("world.ui.app.notReady")
                        ) : (
                          t("world.ui.app.emptySeat")
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
              <label className="world-field">{t("world.ui.app.chooseToken")}</label>
              <div className="world-token-picker">
                {TOKENS.map((token, i) => (
                  <button
                    key={token}
                    className={g.players[g.self].token === i ? "selected" : ""}
                    disabled={busy || g.players.some((p, j) => j !== g.self && p.token === i)}
                    onClick={() => void send({ type: "token", token: i })}
                  >
                    <TokenIcon token={i} />
                    <span>{tc(`world.token.${i}` as WorldCardKey)}</span>
                  </button>
                ))}
              </div>
              <div className="world-lobby-actions">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void send({ type: "ready" })}
                >
                  {g.players[g.self].ready ? t("world.ui.app.unready") : t("world.ui.app.imReady")}
                  <Check size={17} />
                </button>
                {g.host === g.players[g.self].id && (
                  <button
                    className="secondary"
                    disabled={busy || g.players.length < 2 || !g.players.every((p) => p.ready)}
                    onClick={() => void send({ type: "start" })}
                  >
                    {t("world.ui.app.start")}
                  </button>
                )}
              </div>
              <button
                className="text-button"
                disabled={busy}
                onClick={() => void send({ type: "leave" })}
              >
                {t("world.ui.app.leave")}
              </button>
              <p className="small-note">{t("world.ui.app.ownBrowser")}</p>
            </div>
            <div className="world-lobby-art">
              <PrintArt
                art="world"
                alt={t("world.ui.app.lobbyArtAlt")}
                sizes="(max-width: 820px) 1px, (max-width: 1400px) calc(81vw - 440px), 690px"
                loading="lazy"
              />
              <span>{t("world.ui.app.lobbyArtCaption")}</span>
            </div>
          </section>
        ) : (
          <>
            <div className="world-room-heading">
              <span>{t("world.ui.app.tableHeading")}</span>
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
              alt={t("world.ui.app.welcomeArtAlt")}
              sizes="(max-width: 650px) calc(100vw - 40px), (max-width: 900px) calc((100vw - 88px) / 2), (max-width: 1256px) calc(56.4vw - 31.6px), 677px"
              fetchPriority="high"
              loading="eager"
            />
          </div>
          <div className="world-welcome-copy">
            <span className="world-eyebrow">{t("world.ui.app.eyebrow")}</span>
            <h1>{t("world.ui.app.brand")}</h1>
            <p>{t("world.ui.app.tagline")}</p>
            <div className="world-welcome-buttons">
              <button
                className="primary"
                onClick={() => {
                  setError("");
                  setModal("create");
                }}
              >
                <Users size={18} />
                {t("world.ui.app.create")}
              </button>
              <button
                className="secondary"
                onClick={() => {
                  setError("");
                  setModal("join");
                }}
              >
                {t("world.ui.app.joinWithCode")}
              </button>
              <button className="world-learn" onClick={() => setTutorial(true)}>
                <BookOpen size={20} />
                <span>
                  {t("world.ui.app.tutorial")}
                  <b>{t("world.ui.app.tutorialNote")}</b>
                </span>
              </button>
              {last && (
                <button className="resume-button" onClick={() => void load(last, true)}>
                  <RotateCcw size={14} />
                  {t("world.ui.app.resume")}
                  <span>{last}</span>
                </button>
              )}
            </div>
            <div className="world-facts">
              <span>{t("world.ui.app.factPlayers")}</span>
              <i />
              <span>{t("world.ui.app.factCards")}</span>
            </div>
          </div>
        </section>
      )}
      {g && !online && (
        <div className="connection-notice" role="status">
          {t("world.ui.app.offline")}
        </div>
      )}
      <Modal
        open={modal === "create" || modal === "join"}
        onClose={() => setModal("")}
        title={modal === "create" ? t("world.ui.app.create") : t("world.ui.app.join")}
        description={modal === "create" ? t("world.ui.app.createNote") : t("world.ui.app.joinNote")}
      >
        <form
          className="entry-form"
          onSubmit={(e) => {
            e.preventDefault();
            void enter(modal === "create" ? "create" : "join");
          }}
        >
          <label htmlFor="world-name">{t("world.ui.app.nickname")}</label>
          <input
            id="world-name"
            autoComplete="nickname"
            maxLength={16}
            required
            placeholder={t("world.ui.app.nicknamePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {modal === "create" ? (
            <>
              <label htmlFor="world-capacity">{t("world.ui.app.roomSize")}</label>
              <select
                id="world-capacity"
                className="world-select"
                value={capacity}
                onChange={(e) => setCapacity(+e.target.value)}
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {t("world.ui.app.seats", { count: n })}
                  </option>
                ))}
              </select>
              <p className="small-note">{t("world.ui.app.createRules")}</p>
            </>
          ) : (
            <>
              <label htmlFor="world-code">{t("world.ui.app.codeLabel")}</label>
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
            {busy
              ? t("world.ui.app.preparing")
              : modal === "create"
                ? t("world.ui.app.create")
                : t("world.ui.app.join")}
          </button>
        </form>
      </Modal>
      <Modal
        open={modal === "manual"}
        onClose={() => setModal("")}
        title={t("world.ui.app.manualTitle")}
        description={t("world.ui.app.manualNote")}
        wide
        className="manual-dialog world-manual-dialog"
      >
        <WorldManual classic={!!g && !g.j} legacy={g?.j?.version === 1} />
      </Modal>
      <Toaster position="top-center" theme="dark" richColors closeButton />
      <footer className="world-footer game-footer">
        <span>{t("world.ui.app.footerInvite")}</span>
        <button onClick={() => setModal("manual")}>{t("world.ui.app.footerCredit")}</button>
      </footer>
    </main>
  );
}
