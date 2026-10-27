import { RESOURCES, LABEL, COLOR, type Hand } from "@/lib/board";
import { COST } from "@/lib/game";
import { ResourceIcon } from "./board";
export function missingCost(kind: string, hand: Hand) {
  return RESOURCES.filter((r) => hand[r] < (COST[kind][r] || 0))
    .map((r) => `${(COST[kind][r] || 0) - hand[r]} ${LABEL[r]}`)
    .join("、");
}
export function Cost({ kind, hand }: { kind: string; hand?: Hand }) {
  return (
    <span className="cost-chips">
      {RESOURCES.filter((r) => COST[kind][r]).map((r) => {
        const need = COST[kind][r]!,
          have = hand ? Math.min(hand[r], need) : need;
        return (
          <span
            key={r}
            className={`cost-item ${have >= need ? "cost-met" : "cost-short"}`}
            title={`${LABEL[r]}：需要 ${need}，${hand ? `拥有 ${hand[r]}` : "建造费用"}`}
            aria-label={`${LABEL[r]}需要${need}${hand ? `，拥有${hand[r]}` : ""}`}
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
