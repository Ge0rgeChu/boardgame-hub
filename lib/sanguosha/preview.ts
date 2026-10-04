/** Deliberately local interaction fixture, not the multiplayer rules engine. */
export interface PreviewState {
  phase: "attack" | "respond" | "heal" | "complete";
  hand: string[];
  selected: string | null;
  target: string | null;
  hp: number;
  discarded: string[];
  log: string[];
}
export type PreviewAction =
  | { type: "card"; card: string }
  | { type: "target"; target: string }
  | { type: "cancel" }
  | { type: "confirm" }
  | { type: "reset" };
export const createPreview = (): PreviewState => ({
  phase: "attack",
  hand: ["slash", "jink", "peach"],
  selected: null,
  target: null,
  hp: 3,
  discarded: [],
  log: ["演示开始：你使用无技能练习席，当前体力 3 / 4。"],
});
export const expectedCard = (state: PreviewState) =>
  ({ attack: "slash", respond: "jink", heal: "peach", complete: null })[
    state.phase
  ];
export const canConfirm = (state: PreviewState) =>
  Boolean(
    state.selected &&
      state.selected === expectedCard(state) &&
      (state.phase !== "attack" || state.target === "neighbor"),
  );
export function previewReducer(
  state: PreviewState,
  action: PreviewAction,
): PreviewState {
  if (action.type === "reset") return createPreview();
  if (action.type === "cancel")
    return { ...state, selected: null, target: null };
  if (action.type === "card")
    return state.hand.includes(action.card) &&
      action.card === expectedCard(state)
      ? {
          ...state,
          selected: state.selected === action.card ? null : action.card,
          target: null,
        }
      : state;
  if (action.type === "target")
    return state.phase === "attack" &&
      state.selected === "slash" &&
      action.target === "neighbor"
      ? {
          ...state,
          target: state.target === action.target ? null : action.target,
        }
      : state;
  if (!canConfirm(state)) return state;
  const next = {
    ...state,
    hand: state.hand.filter((c) => c !== state.selected),
    discarded: [...state.discarded, state.selected!],
    selected: null,
    target: null,
  };
  if (state.phase === "attack")
    return {
      ...next,
      phase: "respond",
      log: [
        ...state.log,
        "你对右邻使用杀；右邻用闪抵消。演示切换到对方回合：右邻对你使用杀，请响应。",
      ],
    };
  if (state.phase === "respond")
    return {
      ...next,
      phase: "heal",
      log: [
        ...state.log,
        "你打出闪，抵消这张杀。演示切换到你的出牌阶段：用桃回复体力。",
      ],
    };
  return {
    ...next,
    phase: "complete",
    hp: 4,
    log: [
      ...state.log,
      "你使用桃，回复至 4 / 4。选牌、指定目标与响应操作已完成。",
    ],
  };
}
