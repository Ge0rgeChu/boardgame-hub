import { GENERALS } from "./catalog";

/** Only fully implemented classic generals may enter the core setup. */
export const ENABLED_GENERALS = [
  "guanyu",
  "zhangfei",
  "zhaoyun",
  "lvbu",
  "sunquan",
  "ganning",
  "huanggai",
  "huatuo",
  "lvmeng",
  "zhangliao",
  "xuchu",
  "machao",
  "xiahoudun",
] as const;
export type GeneralId = (typeof ENABLED_GENERALS)[number];
export const GENERAL_SKILLS = {
  guanyu: ["wusheng"],
  zhangfei: ["paoxiao"],
  zhaoyun: ["longdan"],
  lvbu: ["wushuang"],
  sunquan: ["zhiheng", "jiuyuan"],
  ganning: ["qixi"],
  huanggai: ["kurou"],
  huatuo: ["jijiu", "qingnang"],
  lvmeng: ["keji"],
  zhangliao: ["tuxi"],
  xuchu: ["luoyi"],
  machao: ["mashu", "tieji"],
  xiahoudun: ["ganglie"],
} as const;
export function coreGeneral(id: string) {
  if (!(ENABLED_GENERALS as readonly string[]).includes(id))
    throw new Error("该武将技能尚未接入");
  return GENERALS.find((g) => g.id === id)!;
}
export function hasSkill(
  player: { general: GeneralId | null },
  skill: (typeof GENERAL_SKILLS)[GeneralId][number],
) {
  return (
    player.general !== null &&
    (GENERAL_SKILLS[player.general] as readonly string[]).includes(skill)
  );
}
