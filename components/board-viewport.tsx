"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Scan, ZoomIn, ZoomOut } from "lucide-react";

export default function BoardViewport({
  expanded,
  viewBox,
  children,
  overlay,
}: {
  expanded: boolean;
  viewBox?: string;
  children: ReactNode;
  overlay: ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const center = useRef({ x: 0.5, y: 0.5 });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<"readable" | "fit" | number>("readable");
  const bounds = viewBox?.split(" ").map(Number);
  const width = bounds?.[2] ?? (expanded ? 940 : 820),
    height = bounds?.[3] ?? (expanded ? 980 : 744);
  const fit = size.width ? Math.min(size.width / width, size.height / height) : 0.72;
  const readable = Math.max(fit, size.width <= 600 ? 0.82 : 0.72);
  const scale = view === "fit" ? fit : view === "readable" ? readable : Math.max(fit, view);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: el.clientWidth, height: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollLeft = center.current.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = center.current.y * el.scrollHeight - el.clientHeight / 2;
  }, [scale, size.width, size.height]);
  const overflowing = width * scale > size.width + 2 || height * scale > size.height + 2;
  return (
    <section className="board-frame" aria-label="棋盘视图">
      <div className="board-canvas">
        <div
          className="game-board-viewport"
          ref={viewport}
          tabIndex={0}
          aria-label="棋盘滚动区域，可用方向键或触摸滑动"
          onScroll={(e) => {
            const el = e.currentTarget;
            center.current = {
              x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
              y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
            };
          }}
        >
          <div
            className="game-board-inner"
            style={{ width: width * scale, height: height * scale }}
          >
            {children}
          </div>
        </div>
        {overlay}
      </div>
      <div className="board-view-controls">
        <div className="board-view-modes">
          <button
            aria-pressed={view === "readable"}
            onClick={() => {
              center.current = { x: 0.5, y: 0.5 };
              setView("readable");
            }}
          >
            清晰视图
          </button>
          <button
            aria-pressed={view === "fit"}
            onClick={() => {
              center.current = { x: 0.5, y: 0.5 };
              setView("fit");
            }}
          >
            <Scan size={16} />
            看全岛
          </button>
        </div>
        <div className="board-view-zoom">
          <button
            aria-label="缩小棋盘"
            disabled={scale <= fit + 0.01}
            onClick={() => setView(Math.max(fit, scale - 0.15))}
          >
            <ZoomOut size={18} />
          </button>
          <output aria-label="棋盘缩放比例">{Math.round((scale / readable) * 100)}%</output>
          <button
            aria-label="放大棋盘"
            disabled={scale >= 2}
            onClick={() => setView(Math.min(2, scale + 0.15))}
          >
            <ZoomIn size={18} />
          </button>
        </div>
      </div>
      <p className="board-pan-hint">
        {overflowing
          ? "滑动或滚动棋盘查看四周 · 看全岛可查看完整布局"
          : "完整岛屿已显示 · 可放大查看数字与落子位置"}
      </p>
    </section>
  );
}
