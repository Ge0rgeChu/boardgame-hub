import { RESOURCES, COLOR, type Hand } from "@/lib/isle/board";
import { COST } from "@/lib/isle/game";
import { translate, type Lang } from "@/lib/i18n/core";
import { useT } from "@/lib/i18n/react";
import { isle } from "@/lib/isle/messages";
import { isleBook } from "@/lib/isle/book";
import { ResourceIcon } from "./board";
export function missingCost(kind: string, hand: Hand, lang: Lang = "zh") {
  return RESOURCES.filter((r) => hand[r] < (COST[kind][r] || 0))
    .map((r) =>
      translate(isleBook, lang, "isle.card.cost.missing", {
        count: (COST[kind][r] || 0) - hand[r],
        resource: translate(isle, lang, `isle.res.${r}`),
      }),
    )
    .join(translate(isleBook, lang, "isle.card.cost.separator"));
}
export function Cost({ kind, hand }: { kind: string; hand?: Hand }) {
  const t = useT(isleBook),
    res = useT(isle);
  return (
    <span className="cost-chips">
      {RESOURCES.filter((r) => COST[kind][r]).map((r) => {
        const need = COST[kind][r]!,
          have = hand ? Math.min(hand[r], need) : need,
          resource = res(`isle.res.${r}`);
        return (
          <span
            key={r}
            className={`cost-item ${have >= need ? "cost-met" : "cost-short"}`}
            title={
              hand
                ? t("isle.card.cost.titleHave", { resource, need, have: hand[r] })
                : t("isle.card.cost.titleBuild", { resource, need })
            }
            aria-label={
              hand
                ? t("isle.card.cost.ariaHave", { resource, need, have: hand[r] })
                : t("isle.card.cost.aria", { resource, need })
            }
          >
            <span className="cost-units">
              {Array.from({ length: need }, (_, i) => (
                <span
                  key={i}
                  data-satisfied={i < have}
                  style={{ color: i < have ? COLOR[r] : "#708882" }}
                >
                  <ResourceIcon type={r} size={13} />
                </span>
              ))}
            </span>
            <b>{hand ? `${have}/${need}` : need}</b>
          </span>
        );
      })}
    </span>
  );
}
