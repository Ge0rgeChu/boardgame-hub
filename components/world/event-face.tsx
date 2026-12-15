import { Mail, Sparkles, Gift, KeyRound, ArrowRight, Coins } from "lucide-react";
import type { BalancedEvent } from "@/lib/world/balanced-cards";
import { useT } from "@/lib/i18n/react";
import { cardTextKeys, worldCards, type WorldCardKey } from "@/lib/world/card-text";
import { worldUi } from "@/lib/world/ui";

export function EventFace({ card, footer }: { card: BalancedEvent; footer?: React.ReactNode }) {
  const t = useT(worldUi),
    tc = useT(worldCards),
    keys = cardTextKeys(card.id),
    deck = tc(card.deck === "chance" ? "world.jailSpace.chance" : "world.jailSpace.chest"),
    title = tc(keys.title as WorldCardKey);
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
      aria-label={t("world.ui.event.aria", { deck, title })}
    >
      <header>
        <span>{deck}</span>
        <small>
          {card.effect === "free"
            ? t("world.ui.event.keep")
            : card.effect === "choice"
              ? t("world.ui.event.choose")
              : t("world.ui.event.now")}
        </small>
      </header>
      <div className="jail-card-art">
        <Icon size={32} strokeWidth={1.6} />
      </div>
      <h3>{title}</h3>
      <p>{tc(keys.body as WorldCardKey)}</p>
      <footer>
        {footer ??
          (card.source === "classic"
            ? t("world.ui.event.classic")
            : card.source === "community"
              ? t("world.ui.event.community")
              : t("world.ui.event.new"))}
      </footer>
    </article>
  );
}
