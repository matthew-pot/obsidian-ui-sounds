// 持ち込んだ音声の置き場所。プラグインのフォルダより同期で他の端末に届きやすいので、Vault 内に置く。

import { normalizePath, TFile, type App } from "obsidian";

const AUDIO_EXTENSIONS = ["mp3", "wav", "m4a", "ogg", "oga", "opus", "webm", "flac", "aac", "3gp"];

/** フォルダ内の音声ファイル（取り込んだものと、利用者が直接置いたもの）。名前順。 */
export function listUserSounds(app: App, folder: string): TFile[] {
  const dir = app.vault.getFolderByPath(normalizePath(folder));
  if (!dir) return [];
  return dir.children
    .filter((f): f is TFile => f instanceof TFile && AUDIO_EXTENSIONS.includes(f.extension.toLowerCase()))
    .sort((a, b) => a.basename.localeCompare(b.basename));
}

export async function readUserSound(app: App, path: string): Promise<ArrayBuffer | null> {
  const file = app.vault.getFileByPath(path);
  return file ? app.vault.readBinary(file) : null;
}

/** 変換済みの MP3 を、名前が重ならないようにしてフォルダに保存する。 */
export async function saveUserSound(app: App, folder: string, originalName: string, data: ArrayBuffer): Promise<TFile> {
  const dir = normalizePath(folder);
  if (!app.vault.getFolderByPath(dir)) await app.vault.createFolder(dir);
  const base = originalName.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|#^[\]]/g, " ").trim() || "sound";
  let path = normalizePath(`${dir}/${base}.mp3`);
  for (let i = 2; app.vault.getAbstractFileByPath(path); i++) path = normalizePath(`${dir}/${base} ${i}.mp3`);
  return app.vault.createBinary(path, data);
}

export const ACCEPT = "audio/*," + AUDIO_EXTENSIONS.map((e) => `.${e}`).join(",");
