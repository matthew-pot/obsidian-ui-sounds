// 音の指し方。設定には文字列で保存する。
//   theme:<テーマID>:<操作>  … 埋め込みの音
//   user:<Vault内のパス>     … 持ち込んだ音

import { ACTIONS, type Action } from "./actions";

export type SoundRef =
  | { kind: "theme"; theme: string; action: Action }
  | { kind: "user"; path: string };

export function themeRef(theme: string, action: Action): string {
  return `theme:${theme}:${action}`;
}

export function userRef(path: string): string {
  return `user:${path}`;
}

export function parseRef(ref: string): SoundRef | null {
  if (ref.startsWith("user:")) {
    const path = ref.slice("user:".length);
    return path ? { kind: "user", path } : null;
  }
  const m = /^theme:([^:]+):([a-z]+)$/.exec(ref);
  if (m && (ACTIONS as readonly string[]).includes(m[2]!)) {
    return { kind: "theme", theme: m[1]!, action: m[2] as Action };
  }
  return null;
}
