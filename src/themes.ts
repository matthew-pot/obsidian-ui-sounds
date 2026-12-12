// テーマごとの既定の音。main.js に Base64 の文字列として埋め込む（仕様書「配布方式と容量」）。
// 文字列のまま置いておき、使う音だけを再生の直前（または起動時の先読み）で展開する。

import type { Action } from "./actions";
import standardClipboard from "../sounds/standard/clipboard.mp3";
import standardComplete from "../sounds/standard/complete.mp3";
import standardCreate from "../sounds/standard/create.mp3";
import standardDelete from "../sounds/standard/delete.mp3";
import standardMove from "../sounds/standard/move.mp3";
import standardStartup from "../sounds/standard/startup.mp3";
import standardSwitch from "../sounds/standard/switch.mp3";

export interface Theme {
  id: string;
  /** テーマ名は固有名詞として、どの言語でもこのまま表示する。 */
  name: string;
  sounds: Record<Action, string>;
}

export const THEMES: readonly Theme[] = [
  {
    id: "standard",
    name: "Standard",
    sounds: {
      create: standardCreate,
      delete: standardDelete,
      move: standardMove,
      complete: standardComplete,
      clipboard: standardClipboard,
      startup: standardStartup,
      switch: standardSwitch,
    },
  },
];

export const DEFAULT_THEME = "standard";

export function findTheme(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}
