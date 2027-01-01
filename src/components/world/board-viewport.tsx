"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Focus, Scan, ZoomIn, ZoomOut } from "lucide-react";
import { useT } from "@/lib/i18n/react";
import { worldUi } from "@/lib/world/ui";
import { UiButton } from "../shared/ui-button";

export default function WorldBoardViewport({
  children,
  position,
  moving,
  extra,
}: {
  children: ReactNode;
  position: number;
  moving: number | null;
  /** Shown with the view controls, beside the board on a wide screen. */
  extra?: ReactNode;
}) {
  const t = useT(worldUi);
  const viewport = useRef<HTMLDivElement>(null),
    center = useRef({ x: 0.9, y: 0.9 });
  const [available, setAvailable] = useState(0),
    [fitLimit, setFitLimit] = useState(0),
    [view, setView] = useState<"readable" | "fit" | number>("fit");
  const readable = Math.max(960, available),
    fit = fitLimit ? Math.min(available, fitLimit) : available,
    width = view === "fit" ? fit : view === "readable" ? readable : view;
  function locate(tile: number, behavior: ScrollBehavior = "auto") {
    const el = viewport.current,
      target = el?.querySelector<HTMLElement>(`[data-world-tile="${tile}"]`);
    if (!el || !target) return;
    const a = el.getBoundingClientRect(),
      b = target.getBoundingClientRect();
    el.scrollTo({
      left: el.scrollLeft + b.x - a.x + b.width / 2 - el.clientWidth / 2,
      top: el.scrollTop + b.y - a.y + b.height / 2 - el.clientHeight / 2,
      behavior,
    });
  }
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => {
      setAvailable(el.clientWidth);
      // A table that fills the window gives this area a height of its own: the whole board
      // fits inside it. Elsewhere (a tutorial, which scrolls) keep the board within a
      // desktop-sized reading area. The cap on the top reserve also works when a tutorial
      // introduces the table below the fold; scrolling the page must not change the scale.
      const top = Math.min(Math.max(el.getBoundingClientRect().top, 0), 280);
      setFitLimit(
        el.closest(".ui-table[data-fit]") &&
          matchMedia("(min-width:1000px) and (min-height:640px)").matches
          ? el.clientHeight
          : matchMedia("(min-width:821px)").matches
            ? Math.max(360, window.innerHeight - top - 96)
            : 0,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollLeft = center.current.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = center.current.y * el.scrollHeight - el.clientHeight / 2;
  }, [width]);
  useLayoutEffect(() => {
    if (!available) return;
    locate(position);
  }, [position, !!available]);
  useLayoutEffect(() => {
    if (moving === null) return;
    const el = viewport.current,
      pawn = el?.querySelector<HTMLElement>(".world-token.moving");
    if (!el || !pawn) return;
    const a = el.getBoundingClientRect(),
      b = pawn.getBoundingClientRect();
    if (
      b.left < a.left + 30 ||
      b.right > a.right - 30 ||
      b.top < a.top + 30 ||
      b.bottom > a.bottom - 30
    )
      el.scrollTo({
        left: el.scrollLeft + b.x - a.x + b.width / 2 - el.clientWidth / 2,
        top: el.scrollTop + b.y - a.y + b.height / 2 - el.clientHeight / 2,
      });
  });
  return (
    <div className="world-board-view">
      <div className="world-view-side">
        <div className="world-view-controls" aria-label={t("world.ui.view.controls")}>
          <div>
            <UiButton
              size="compact"
              aria-pressed={view === "readable"}
              onClick={() => setView("readable")}
            >
              {t("world.ui.view.readable")}
            </UiButton>
            <UiButton size="compact" aria-pressed={view === "fit"} onClick={() => setView("fit")}>
              <Scan size={16} />
              {t("world.ui.view.fit")}
            </UiButton>
            <UiButton
              size="compact"
              onClick={() =>
                locate(
                  position,
                  matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                )
              }
            >
              <Focus size={16} />
              {t("world.ui.view.mine")}
            </UiButton>
          </div>
          <div>
            <UiButton
              size="compact"
              aria-label={t("world.ui.view.zoomOut")}
              disabled={width <= fit}
              onClick={() => setView(Math.max(fit, width - 160))}
            >
              <ZoomOut size={18} />
            </UiButton>
            <output aria-label={t("world.ui.view.zoom")}>{Math.round((width / 960) * 100)}%</output>
            <UiButton
              size="compact"
              aria-label={t("world.ui.view.zoomIn")}
              disabled={width >= 1600}
              onClick={() => setView(Math.min(1600, width + 160))}
            >
              <ZoomIn size={18} />
            </UiButton>
          </div>
        </div>
        <p className="world-view-hint">
          {view === "fit" ? t("world.ui.view.fitHint") : t("world.ui.view.readableHint")}
        </p>
        {extra}
      </div>
      <div
        ref={viewport}
        className={`world-readable-scroll ${view === "fit" ? "fit" : ""}`}
        tabIndex={0}
        aria-label={t("world.ui.view.scroll")}
        onScroll={(e) => {
          const el = e.currentTarget;
          center.current = {
            x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
            y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
          };
        }}
      >
        <div className="world-readable-canvas" style={{ width: width || "100%" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
