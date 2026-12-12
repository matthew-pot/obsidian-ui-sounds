// 対象の7操作と、同時発生時の優先度（仕様書「対象操作と初期設定」「同時発生時の優先制御」）。

/** 設定画面に並べる順。 */
export const ACTIONS = ["create", "delete", "move", "complete", "clipboard", "startup", "switch"] as const;
export type Action = (typeof ACTIONS)[number];

/** 優先制御にかかる操作。数が小さいほど優先する。「起動」は他と重ならないので対象外。 */
export const PRIORITY: Record<Exclude<Action, "startup">, number> = {
  delete: 1,
  create: 2,
  move: 3,
  complete: 4,
  clipboard: 5,
  switch: 6,
};
export type ArbitratedAction = keyof typeof PRIORITY;
