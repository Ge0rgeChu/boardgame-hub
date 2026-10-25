import type { CSSProperties, ReactNode } from "react";
import { Shield, Route, Wheat, Scale, Star } from "lucide-react";
import { DEVELOPMENT_CARDS } from "@/lib/development-cards";
import type { DevKind } from "@/lib/game";
const ICONS = { knight: Shield, roads: Route, plenty: Wheat, monopoly: Scale, vp: Star };
export default function DevelopmentCard({
  kind,
  children,
  status,
  compact = false,
  pirate = false,
}: {
  kind: DevKind;
  children?: ReactNode;
  status?: string;
  compact?: boolean;
  pirate?: boolean;
}) {
  const card = DEVELOPMENT_CARDS[kind],
    Icon = ICONS[kind];
  return (
    <article
      className={`illustrated-card ${compact ? "compact-card" : ""} dev-${kind}`}
      style={{ "--card-accent": card.color } as CSSProperties}
    >
      <div
        className="dev-card-art"
        style={{
          backgroundPosition: `${(card.index % 3) * 50}% ${Math.floor(card.index / 3) * 100}%`,
        }}
        role="img"
        aria-label={`${card.name}卡原创插画`}
      >
        <span className="card-classification">
          {kind === "vp" ? "+1 胜利点" : kind === "knight" ? "骑士卡" : "进步卡"}
        </span>
      </div>
      <div className="dev-card-copy">
        <h3>
          <Icon size={19} />
          {card.name}
        </h3>
        <p>
          {pirate && kind === "knight"
            ? "把连接主岛、最靠近起点的一艘普通船升级为战船。"
            : card.effect}
        </p>
        {status && <span className="card-status">{status}</span>}
        {children}
      </div>
    </article>
  );
}
