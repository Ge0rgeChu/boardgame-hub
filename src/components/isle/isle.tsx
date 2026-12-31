"use client";
import { withBase } from "@/lib/base-path";
import { ScenarioPicker, SeaManual } from "./seafarers";
import { SEA_SCENARIOS, type SeaScenario } from "@/lib/isle/seafarers-maps";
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
import { SoundToggle } from "../sound-toggle";
import { ClockFields } from "./turn-clock";
import { useTableAudio } from "./table-audio";
import { validClockSettings } from "@/lib/isle/clock-settings";
import { startRoomPolling } from "@/lib/room-poll";
import Board from "./board";
import { OceanBackdrop } from "./table-motion";
import { DEMO_BOARD } from "@/lib/isle/board";
import { type GameView, type Action } from "@/lib/isle/game";
import GameTable, { Lobby } from "./game-table";
import Tutorial from "./tutorial";
import SeafarersTutorial from "./seafarers-tutorial";
import { Modal, Rules } from "./game-panels";
import { DuoManual } from "./isle-duo";
import { LanguageToggle } from "../language-toggle";
import { useIsleText } from "./isle-text";
import { useErrorText } from "@/lib/i18n/react";
import type { Bundle } from "@/lib/i18n/core";
import { isle } from "@/lib/isle/messages";
import { isleUi } from "@/lib/isle/ui";
const ERRORS: readonly Bundle[] = [isle, isleUi];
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
  const { t } = useIsleText(),
    errorText = useErrorText(ERRORS);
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
    [manual, setManual] = useState<"base" | "sea" | "duo">("base");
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
      const res = await fetch(withBase(`/api/game?code=${encodeURIComponent(room)}`), {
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
        if (res.status !== 401) setError(errorText(data));
      } else toast.error(errorText(data));
      return false;
    } catch {
      setOnline(false);
      if (initial) {
        setCode(room);
        setModal("join");
        setError(t("isle.ui.err.offline"));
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
            withBase(`/api/game?code=${room}&since=${gameRef.current?.revision ?? -1}`),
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
              setError(errorText(data));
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
    const res = await fetch(withBase("/api/game"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json()) as { game: GameView; error: string; left?: boolean };
    if (data.game) updateGame(data.game);
    if (!res.ok)
      throw new RoomRequestError(errorText(data, t("isle.ui.err.retry")), res.status, data.game);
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
      toast.error(e instanceof Error ? e.message : t("isle.ui.err.incomplete"));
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
      setError(e instanceof Error ? e.message : t("isle.ui.err.enter"));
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
          aria-label={t("isle.ui.header.home")}
        >
          <Hexagon size={27} />
          <strong>{t("isle.ui.header.name")}</strong>
          <span>{t("isle.ui.header.edition")}</span>
        </button>
        <div className="top-actions game-actions">
          {g && (
            <span
              className={`connection ${online ? "" : "offline"}`}
              title={online ? t("isle.ui.header.syncing") : t("isle.ui.header.offline")}
            >
              {online ? <Wifi size={15} /> : <WifiOff size={15} />}
              <span>{online ? t("isle.ui.header.online") : t("isle.ui.header.reconnecting")}</span>
            </span>
          )}
          <button
            aria-label={t("isle.ui.header.rules")}
            onClick={() => {
              setManual(g?.sea || tutorial === "sea" ? "sea" : g?.capacity === 2 ? "duo" : "base");
              setModal("rules");
            }}
          >
            <BookOpen size={17} />
            <span>{t("isle.ui.header.rules")}</span>
          </button>
          <button aria-label={t("isle.ui.header.hub")} onClick={onExit}>
            <ArrowLeft size={16} />
            <span>{t("isle.ui.header.hub")}</span>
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
              {t("isle.ui.header.soundUnlock")}
            </button>
          )}
          <LanguageToggle />
        </div>
      </header>
      {loading ? (
        <div className="loading-room">
          <LoaderCircle className="spinner" />
          <p>{t("isle.ui.home.loading")}</p>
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
          <GameTable
            g={g}
            send={send}
            busy={busy}
            onHome={goHome}
            onAudioState={onAudioState}
            onManual={() => {
              setManual("duo");
              setModal("rules");
            }}
          />
        )
      ) : (
        <>
          <section className="welcome">
            <div className="welcome-copy">
              <div className="eyebrow">{t("isle.ui.home.eyebrow")}</div>
              <h1>{t("isle.ui.home.title")}</h1>
              <p className="intro">{t("isle.ui.home.intro")}</p>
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
                    {t("isle.ui.home.create")}
                  </span>
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    setError("");
                    setModal("join");
                  }}
                >
                  {t("isle.ui.home.join")}
                </button>
                <button className="tutorial-link" onClick={() => setTutorial("base")}>
                  <BookOpen size={18} />
                  <span>
                    {t("isle.ui.home.tutorial")}
                    <b>{t("isle.ui.home.tutorialNote")}</b>
                  </span>
                </button>
                <button
                  className="tutorial-link expansion-tutorial-link"
                  onClick={() => setTutorial("paired")}
                >
                  <Users size={18} />
                  <span>
                    {t("isle.ui.home.paired")}
                    <b>{t("isle.ui.home.pairedNote")}</b>
                  </span>
                </button>
                <button
                  className="tutorial-link sea-tutorial-link"
                  onClick={() => setTutorial("sea")}
                >
                  <BookOpen size={18} />
                  <span>
                    {t("isle.ui.home.sea")}
                    <b>{t("isle.ui.home.seaNote")}</b>
                  </span>
                </button>
                {lastRoom && (
                  <button className="resume-button" onClick={() => getRoom(lastRoom, true)}>
                    <RotateCcw size={15} />
                    {t("isle.ui.home.resume")} <span>{lastRoom}</span>
                  </button>
                )}
              </div>
              <div className="game-facts">
                <span>{t("isle.ui.home.friends")}</span>
                <i />
                <span>{t("isle.ui.home.modes")}</span>
              </div>
            </div>
            <div className="island-stage">
              <div className="board-kicker">
                <span>{t("isle.ui.home.board")}</span>
                <span>{t("isle.ui.home.boardNote")}</span>
              </div>
              <Board
                board={DEMO_BOARD}
                robber={DEMO_BOARD.tiles.find((t) => t.resource === "desert")!.id}
              />
            </div>
          </section>
          <footer className="home-footer game-footer">
            <span>{t("isle.ui.home.footer")}</span>
            <button onClick={() => setModal("rules")}>{t("isle.ui.home.credit")}</button>
          </footer>
        </>
      )}
      {g && !online && (
        <div className="connection-notice" role="status">
          {t("isle.ui.home.offline")}
        </div>
      )}
      <Modal
        open={modal === "create" || modal === "join"}
        onClose={() => setModal("")}
        title={modal === "create" ? t("isle.ui.form.create") : t("isle.ui.form.join")}
        description={modal === "create" ? t("isle.ui.form.createText") : t("isle.ui.form.joinText")}
      >
        <form
          className="entry-form"
          onSubmit={(e) => {
            e.preventDefault();
            enter(modal === "create" ? "create" : "join");
          }}
        >
          <label htmlFor="nickname">{t("isle.ui.form.nickname")}</label>
          <input
            id="nickname"
            autoComplete="nickname"
            maxLength={16}
            placeholder={t("isle.ui.form.nicknamePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          {modal === "join" ? (
            <>
              <label htmlFor="room-code">{t("isle.ui.lobby.code")}</label>
              <input
                id="room-code"
                className="code-input"
                placeholder={t("isle.ui.form.codePlaceholder")}
                autoComplete="off"
                maxLength={12}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
            </>
          ) : (
            <>
              <label>{t("isle.ui.form.mode")}</label>
              <RadioGroup
                value={variant}
                onValueChange={(v) => {
                  setVariant(v as "base" | "sea");
                  // The two-player game is base Catan only.
                  if (v === "sea" && capacity === "2") setCapacity("4");
                }}
                className="capacity-options"
              >
                <label className={variant === "base" ? "chosen" : ""}>
                  <RadioGroupItem value="base" />
                  {t("isle.ui.form.base")}
                </label>
                <label className={variant === "sea" ? "chosen" : ""}>
                  <RadioGroupItem value="sea" />
                  {t("isle.ui.form.sea")}
                </label>
              </RadioGroup>
              {variant === "sea" && <ScenarioPicker value={scenario} onChange={setScenario} />}
              <label>{t("isle.ui.form.players")}</label>
              <RadioGroup
                value={capacity === "2" ? "duo" : +capacity > 4 ? "paired" : "base"}
                onValueChange={(v) => setCapacity(v === "paired" ? "6" : v === "duo" ? "2" : "4")}
                className="capacity-options"
              >
                <label className={+capacity > 2 && +capacity < 5 ? "chosen" : ""}>
                  <RadioGroupItem value="base" />
                  {t("isle.ui.form.baseSize")}
                </label>
                <label className={+capacity > 4 ? "chosen" : ""}>
                  <RadioGroupItem value="paired" />
                  {t("isle.ui.form.pairedSize")}
                </label>
                <label
                  className={`duo-option${capacity === "2" ? " chosen" : ""}${variant === "sea" ? " unavailable" : ""}`}
                  title={variant === "sea" ? t("isle.ui.form.duoBaseOnly") : undefined}
                >
                  <RadioGroupItem value="duo" disabled={variant === "sea"} />
                  {t("isle.ui.form.duoSize")}
                  {variant === "sea" && <small>{t("isle.ui.form.duoBaseOnly")}</small>}
                </label>
              </RadioGroup>
              <p className="small-note">
                {variant === "sea"
                  ? t("isle.ui.form.seaNote")
                  : +capacity > 4
                    ? t("isle.ui.form.pairedNote")
                    : capacity === "2"
                      ? t("isle.ui.form.duoNote")
                      : t("isle.ui.form.baseNote")}
              </p>
              <label>{t("isle.ui.form.size")}</label>
              <RadioGroup value={capacity} onValueChange={setCapacity} className="capacity-options">
                {(capacity === "2" ? ["2"] : +capacity > 4 ? ["5", "6"] : ["3", "4"]).map((n) => (
                  <label
                    key={n}
                    htmlFor={`capacity-${n}`}
                    className={capacity === n ? "chosen" : ""}
                  >
                    <RadioGroupItem value={n} id={`capacity-${n}`} />
                    <Users size={19} />
                    {t("isle.ui.form.seats", { count: n })}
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
                  {variant === "sea" ? t("isle.ui.form.seaMap") : t("isle.ui.form.randomIsland")}
                </span>
                <span>
                  <CheckMark />
                  {+capacity > 4
                    ? t("isle.ui.form.pairedRules")
                    : capacity === "2"
                      ? t("isle.ui.form.duoRules")
                      : t("isle.ui.form.baseRules")}
                </span>
                <span>
                  <CheckMark />
                  {variant === "sea" && scenario === "wonders"
                    ? t("isle.ui.form.wonders")
                    : variant === "sea" && scenario === "pirates"
                      ? t("isle.ui.form.pirates")
                      : t("isle.goal.points", {
                          target: variant === "sea" ? SEA_SCENARIOS[scenario].target : 10,
                        })}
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
            {busy
              ? t("isle.ui.form.preparing")
              : modal === "create"
                ? t("isle.ui.form.create")
                : t("isle.ui.form.join")}
            {busy ? <LoaderCircle className="spinner" size={18} /> : null}
          </button>
          <p className="small-note">{t("isle.ui.form.note")}</p>
        </form>
      </Modal>
      <Modal
        open={modal === "rules"}
        onClose={() => setModal("")}
        title={t("isle.ui.manual.title")}
        description={t("isle.ui.manual.text")}
        wide
        className="manual-dialog"
      >
        <div className="sea-manual-tabs">
          <button className={manual === "base" ? "selected" : ""} onClick={() => setManual("base")}>
            {t("isle.ui.manual.base")}
          </button>
          <button className={manual === "sea" ? "selected" : ""} onClick={() => setManual("sea")}>
            {t("isle.ui.form.sea")}
          </button>
          <button className={manual === "duo" ? "selected" : ""} onClick={() => setManual("duo")}>
            {t("isle.ui.manual.duo")}
          </button>
        </div>
        {manual === "sea" ? <SeaManual /> : manual === "duo" ? <DuoManual /> : <Rules />}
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
