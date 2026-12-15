import { GENERALS } from "./catalog";
import { sgsError } from "./messages";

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
  "huangyueying",
  "zhouyu",
  "simayi",
  "guojia",
  "zhenji",
  "luxun",
  "sunshangxiang",
  "daqiao",
  "diaochan",
  "zhugeliang",
  "liubei",
  "caocao",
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
  huangyueying: ["jizhi", "qicai"],
  zhouyu: ["yingzi", "fanjian"],
  simayi: ["fankui", "guicai"],
  guojia: ["tiandu", "yiji"],
  zhenji: ["qingguo", "luoshen"],
  luxun: ["qianxun", "lianying"],
  sunshangxiang: ["jieyin", "xiaoji"],
  daqiao: ["guose", "liuli"],
  diaochan: ["lijian", "biyue"],
  zhugeliang: ["guanxing", "kongcheng"],
  liubei: ["rende", "jijiang"],
  caocao: ["jianxiong", "hujia"],
} as const;
export const GENERAL_SEX: Record<GeneralId, "male" | "female"> = {
  guanyu: "male",
  zhangfei: "male",
  zhaoyun: "male",
  lvbu: "male",
  sunquan: "male",
  ganning: "male",
  huanggai: "male",
  huatuo: "male",
  lvmeng: "male",
  zhangliao: "male",
  xuchu: "male",
  machao: "male",
  xiahoudun: "male",
  huangyueying: "female",
  zhouyu: "male",
  simayi: "male",
  guojia: "male",
  zhenji: "female",
  luxun: "male",
  sunshangxiang: "female",
  daqiao: "female",
  diaochan: "female",
  zhugeliang: "male",
  liubei: "male",
  caocao: "male",
};
export function coreGeneral(id: string) {
  if (!(ENABLED_GENERALS as readonly string[]).includes(id))
    throw sgsError("sgs.err.generalUnavailable");
  return GENERALS.find((g) => g.id === id)!;
}
export function hasSkill(
  player: { general: GeneralId | null },
  skill: (typeof GENERAL_SKILLS)[GeneralId][number],
) {
  return (
    player.general !== null && (GENERAL_SKILLS[player.general] as readonly string[]).includes(skill)
  );
}
