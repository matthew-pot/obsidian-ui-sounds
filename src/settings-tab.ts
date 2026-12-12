// 設定画面（仕様書「設定画面」）。全体の設定とテーマを上に、操作ごとの行を下に並べる。
//
// Obsidian 1.13 以降は getSettingDefinitions() の定義から画面を作り、設定の検索にも載る。
// それより前の版（minAppVersion は 1.8.7）では display() で同じ行を作る。
// どちらの経路でも、行の中身は下の fill* 関数ひとつで作る。

import {
  Notice,
  PluginSettingTab,
  requireApiVersion,
  Setting,
  type DropdownComponent,
  type ExtraButtonComponent,
  type SettingDefinitionItem,
} from "obsidian";
import { ACTIONS, type Action } from "./actions";
import { convertToMp3, MAX_SECONDS } from "./convert";
import type UISoundsPlugin from "./main";
import { fillSoundOptions } from "./sound-options";
import { THEMES } from "./themes";
import { ACCEPT, saveUserSound } from "./user-sounds";

/** 1行分の中身を作る関数。行の名前と説明は呼び出し側で付ける。 */
type Fill = (setting: Setting) => void;

interface Row {
  name: string;
  desc?: string;
  fill: Fill;
}

export class UISoundsSettingTab extends PluginSettingTab {
  constructor(private readonly plugin: UISoundsPlugin) {
    super(plugin.app, plugin);
  }

  /** 1.13 以降：宣言的な定義。設定の検索はここの名前と説明を使う。 */
  getSettingDefinitions(): SettingDefinitionItem[] {
    const { t } = this.plugin;
    const render = (row: Row) => ({
      name: row.name,
      desc: row.desc,
      render: (setting: Setting) => this.renderRow(setting, row),
    });
    return [
      ...this.generalRows().map(render),
      { type: "group", id: "actions", heading: t("settings.actions"), items: this.actionRows().map(render) },
      { type: "group", id: "yours", heading: t("settings.yours"), items: this.yourRows().map(render) },
    ];
  }

  /** 1.13 より前の版のための描画。1.13 以降は定義があるので呼ばれない。 */
  display(): void {
    this.renderLegacy();
  }

  private renderLegacy(): void {
    const { containerEl } = this;
    const { t } = this.plugin;
    containerEl.empty();
    for (const row of this.generalRows()) this.renderRow(new Setting(containerEl), row);
    new Setting(containerEl).setName(t("settings.actions")).setHeading();
    for (const row of this.actionRows()) this.renderRow(new Setting(containerEl), row);
    new Setting(containerEl).setName(t("settings.yours")).setHeading();
    for (const row of this.yourRows()) this.renderRow(new Setting(containerEl), row);
  }

  /** テーマの変更や音の取り込みで選択肢が変わったときに描き直す。 */
  private rerender(): void {
    if (requireApiVersion("1.13.0")) this.update();
    else this.renderLegacy();
  }

  private renderRow(setting: Setting, row: Row): void {
    setting.setName(row.name);
    if (row.desc !== undefined) setting.setDesc(row.desc);
    row.fill(setting);
  }

  // --- 行の中身 ---

  private generalRows(): Row[] {
    const { plugin } = this;
    const { t, settings } = plugin;
    return [
      {
        name: t("settings.mute"),
        desc: t("settings.mute.desc"),
        fill: (s) => {
          s.addToggle((tg) =>
            tg.setValue(settings.muted).onChange(async (v) => {
              settings.muted = v;
              await plugin.saveSettings();
            }),
          );
        },
      },
      {
        name: t("settings.volume"),
        fill: (s) => {
          s.addSlider((sl) =>
            sl
              .setLimits(0, 100, 5)
              .setValue(settings.volume)
              .onChange(async (v) => {
                settings.volume = v;
                await plugin.saveSettings();
              }),
          );
        },
      },
      {
        name: t("settings.theme"),
        desc: t("settings.theme.desc"),
        fill: (s) => {
          s.addDropdown((d) => {
            for (const theme of THEMES) d.addOption(theme.id, theme.name);
            d.setValue(settings.theme).onChange(async (v) => {
              settings.theme = v;
              await plugin.saveSettings();
              this.rerender();
            });
          });
        },
      },
    ];
  }

  private actionRows(): Row[] {
    const { t } = this.plugin;
    return ACTIONS.map((action) => ({
      name: t(`action.${action}`),
      desc: t(`action.${action}.desc`),
      fill: (s: Setting) => this.fillAction(s, action),
    }));
  }

  private fillAction(setting: Setting, action: Action): void {
    const { plugin } = this;
    const { t, settings } = plugin;
    const conf = settings.actions[action];
    let dropdown: DropdownComponent | null = null;
    let reset: ExtraButtonComponent | null = null;

    setting
      .setClass("ui-sounds-action")
      .addToggle((tg) =>
        tg
          .setTooltip(t("settings.enabled"))
          .setValue(conf.enabled)
          .onChange(async (v) => {
            conf.enabled = v;
            await plugin.saveSettings();
          }),
      )
      .addDropdown((d) => {
        dropdown = d;
        d.selectEl.setAttribute("aria-label", t("settings.sound"));
        fillSoundOptions(plugin, d, action);
        d.onChange(async (v) => {
          conf.sound = v === "" ? null : v;
          reset?.setDisabled(conf.sound === null);
          await plugin.saveSettings();
          void plugin.preview(action);
        });
      })
      .addExtraButton((b) =>
        b
          .setIcon("play")
          .setTooltip(t("settings.preview"))
          .onClick(() => void plugin.preview(action)),
      )
      .addSlider((s) => {
        s.sliderEl.setAttribute("aria-label", t("settings.actionVolume"));
        return s
          .setLimits(0, 100, 5)
          .setValue(conf.volume)
          .onChange(async (v) => {
            conf.volume = v;
            await plugin.saveSettings();
          });
      })
      .addExtraButton((b) => {
        reset = b;
        b.setIcon("rotate-ccw")
          .setTooltip(t("settings.reset"))
          .setDisabled(conf.sound === null)
          .onClick(async () => {
            if (conf.sound === null) return;
            conf.sound = null;
            dropdown?.setValue("");
            b.setDisabled(true);
            await plugin.saveSettings();
          });
      });
  }

  private yourRows(): Row[] {
    const { plugin } = this;
    const { t, settings } = plugin;
    return [
      {
        name: t("settings.folder"),
        desc: t("settings.folder.desc"),
        fill: (s) => {
          s.addText((tx) =>
            tx
              .setPlaceholder("UI Sounds")
              .setValue(settings.userFolder)
              .onChange(async (v) => {
                settings.userFolder = v.trim() || "UI Sounds";
                await plugin.saveSettings();
              }),
          );
        },
      },
      {
        name: t("settings.import"),
        desc: t("settings.import.desc", { seconds: MAX_SECONDS }),
        fill: (s) => {
          s.addButton((b) => b.setButtonText(t("settings.import.button")).onClick(() => this.chooseFile()));
          s.descEl.createDiv({ text: t("settings.rights"), cls: "ui-sounds-rights" });
        },
      },
    ];
  }

  // --- 音声の取り込み ---

  private chooseFile(): void {
    const input = this.containerEl.createEl("input", { type: "file", attr: { accept: ACCEPT } });
    input.addClass("ui-sounds-hidden");
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.remove();
      if (file) void this.importFile(file);
    });
    input.addEventListener("cancel", () => input.remove());
    input.click();
  }

  private async importFile(file: File): Promise<void> {
    const { t, app, settings } = this.plugin;
    try {
      const { data, truncated } = await convertToMp3(await file.arrayBuffer());
      const saved = await saveUserSound(app, settings.userFolder, file.name, data);
      new Notice(
        truncated
          ? t("notice.truncated", { name: saved.basename, seconds: MAX_SECONDS })
          : t("notice.imported", { name: saved.basename }),
      );
      this.rerender();
    } catch (e) {
      console.error("UI Sounds: import failed", e);
      new Notice(t("notice.importFailed", { name: file.name }));
    }
  }
}
