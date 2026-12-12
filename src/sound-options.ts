// 音の選択肢（テーマの音、各テーマの音、持ち込んだ音）。設定画面と音のパネルで共用する。

import type { DropdownComponent } from "obsidian";
import { ACTIONS, type Action } from "./actions";
import type UISoundsPlugin from "./main";
import { themeRef, userRef } from "./sound-ref";
import { findTheme, THEMES } from "./themes";
import { listUserSounds } from "./user-sounds";

export function fillSoundOptions(plugin: UISoundsPlugin, d: DropdownComponent, action: Action): void {
  const { t, settings, app } = plugin;
  const current = settings.actions[action].sound;
  d.addOption("", t("option.themeSound", { theme: findTheme(settings.theme).name }));
  const known = new Set<string>([""]);
  for (const theme of THEMES) {
    for (const a of ACTIONS) {
      const ref = themeRef(theme.id, a);
      d.addOption(ref, t("option.themeAction", { theme: theme.name, action: t(`action.${a}`) }));
      known.add(ref);
    }
  }
  for (const file of listUserSounds(app, settings.userFolder)) {
    const ref = userRef(file.path);
    d.addOption(ref, t("option.yours", { name: file.basename }));
    known.add(ref);
  }
  // フォルダの外や、もう無いファイルを選んでいた場合も、選択は消さずに表示する
  if (current !== null && !known.has(current)) d.addOption(current, current.replace(/^user:/, ""));
  d.setValue(current ?? "");
}
