import { Mail, Sparkles, Gift, KeyRound, ArrowRight, Coins } from "lucide-react";
import type { BalancedEvent } from "@/lib/world/balanced-cards";

export function EventFace({ card, footer }: { card: BalancedEvent; footer?: React.ReactNode }) {
  const Icon =
    card.effect === "item"
      ? Gift
      : card.effect === "free"
        ? KeyRound
        : ["move", "back", "forward", "rail", "utility", "choice"].includes(card.effect)
          ? ArrowRight
          : card.effect === "money" || card.effect === "each"
            ? Coins
            : card.deck === "chance"
              ? Sparkles
              : Mail;
  return (
    <article
      className={`jail-card world-event-face ${card.deck}`}
      aria-label={`${card.deck === "chance" ? "机会" : "命运"}：${card.title}`}
    >
      <header>
        <span>{card.deck === "chance" ? "机会" : "命运"}</span>
        <small>
          {card.effect === "free"
            ? "保留至使用"
            : card.effect === "choice"
              ? "选一项执行"
              : "立即执行"}
        </small>
      </header>
      <div className="jail-card-art">
        <Icon size={32} strokeWidth={1.6} />
      </div>
      <h3>{card.title}</h3>
      <p>{card.body}</p>
      <footer>
        {footer ??
          (card.source === "classic"
            ? "经典事件 · 中文改写"
            : card.source === "community"
              ? "社区主题 · 本站调整效果"
              : "本站新增事件")}
      </footer>
    </article>
  );
}
