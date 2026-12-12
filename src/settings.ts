// 設定の形と既定値（仕様書「対象操作と初期設定」「設定画面」）。

import { ACTIONS, type Action } from "./actions";
import { themeRef } from "./sound-ref";
import { DEFAULT_THEME, findTheme } from "./themes";

export interface ActionSettings {
  enabled: boolean;
  /** 個別に選んだ音。null はテーマの音を使う。 */
  sound: string | null;
  /** 0〜100 */
  volume: number;
}

export interface UISoundsSettings {
  muted: boolean;
  /** 0〜100 */
  volume: number;
  theme: string;
  /** 持ち込んだ音声を置く Vault 内のフォルダ */
  userFolder: string;
  actions: Record<Action, ActionSettings>;
}

export function defaultSettings(): UISoundsSettings {
  const actions = {} as Record<Action, ActionSettings>;
  for (const a of ACTIONS) {
    // 表示の切り替えだけは頻度が高いので、初期状態でオフ
    actions[a] = { enabled: a !== "switch", sound: null, volume: 100 };
  }
  return { muted: false, volume: 80, theme: DEFAULT_THEME, userFolder: "UI Sounds", actions };
}

/** 保存されたデータを既定値に重ねる。壊れた値や未知の値は既定値に戻す。 */
export function mergeSettings(saved: unknown): UISoundsSettings {
  const s = defaultSettings();
  if (!isRecord(saved)) return s;
  if (typeof saved.muted === "boolean") s.muted = saved.muted;
  if (isVolume(saved.volume)) s.volume = saved.volume;
  if (typeof saved.theme === "string") s.theme = findTheme(saved.theme).id;
  if (typeof saved.userFolder === "string" && saved.userFolder.trim()) s.userFolder = saved.userFolder.trim();
  if (isRecord(saved.actions)) {
    for (const a of ACTIONS) {
      const v = saved.actions[a];
      if (!isRecord(v)) continue;
      if (typeof v.enabled === "boolean") s.actions[a].enabled = v.enabled;
      if (typeof v.sound === "string" || v.sound === null) s.actions[a].sound = v.sound;
      if (isVolume(v.volume)) s.actions[a].volume = v.volume;
    }
  }
  return s;
}

/** その操作で鳴らす音。個別の選択が無ければテーマの音。 */
export function resolveSound(settings: UISoundsSettings, action: Action): string {
  return settings.actions[action].sound ?? themeRef(settings.theme, action);
}

/** 全体の音量と操作の音量を掛け合わせ、聞こえ方に合わせて二乗した倍率（0〜1）。 */
export function gainFor(settings: UISoundsSettings, action: Action): number {
  const v = (settings.volume / 100) * (settings.actions[action].volume / 100);
  return v * v;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isVolume(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100;
}
