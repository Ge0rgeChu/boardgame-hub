import type { CSSProperties, ReactNode } from "react";
import { Shield, Route, Wheat, Scale, Star } from "lucide-react";
import { developmentCard } from "@/lib/isle/development-cards";
import type { DevKind } from "@/lib/isle/game";
import { useLang, useT } from "@/lib/i18n/react";
import { isleBook } from "@/lib/isle/book";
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
  const { lang } = useLang(),
    t = useT(isleBook),
    card = developmentCard(kind, lang),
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
        aria-label={t("isle.card.art", { name: card.name })}
      >
        <span className="card-classification">
          {t(
            kind === "vp"
              ? "isle.card.kind.vp"
              : kind === "knight"
                ? "isle.card.kind.knight"
                : "isle.card.kind.progress",
          )}
        </span>
      </div>
      <div className="dev-card-copy">
        <h3>
          <Icon size={19} />
          {card.name}
        </h3>
        <p>{pirate && kind === "knight" ? t("isle.card.pirateKnight") : card.effect}</p>
        {status && <span className="card-status">{status}</span>}
        {children}
      </div>
    </article>
  );
}
