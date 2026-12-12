// 設定画面（仕様書「設定画面」）。全体の設定とテーマを上に、操作ごとの行を下に並べる。

import { Notice, PluginSettingTab, Setting, type DropdownComponent, type ExtraButtonComponent } from "obsidian";
import { ACTIONS, type Action } from "./actions";
import { convertToMp3, MAX_SECONDS } from "./convert";
import type UISoundsPlugin from "./main";
import { fillSoundOptions } from "./sound-options";
import { THEMES } from "./themes";
import { ACCEPT, saveUserSound } from "./user-sounds";

export class UISoundsSettingTab extends PluginSettingTab {
  constructor(private readonly plugin: UISoundsPlugin) {
    super(plugin.app, plugin);
  }

  display(): void {
    const { containerEl, plugin } = this;
    const { t, settings } = plugin;
    containerEl.empty();

    new Setting(containerEl)
      .setName(t("settings.mute"))
      .setDesc(t("settings.mute.desc"))
      .addToggle((tg) =>
        tg.setValue(settings.muted).onChange(async (v) => {
          settings.muted = v;
          await plugin.saveSettings();
        }),
      );

    new Setting(containerEl).setName(t("settings.volume")).addSlider((s) =>
      s
        .setLimits(0, 100, 5)
        .setValue(settings.volume)
        .onChange(async (v) => {
          settings.volume = v;
          await plugin.saveSettings();
        }),
    );

    new Setting(containerEl)
      .setName(t("settings.theme"))
      .setDesc(t("settings.theme.desc"))
      .addDropdown((d) => {
        for (const theme of THEMES) d.addOption(theme.id, theme.name);
        d.setValue(settings.theme).onChange(async (v) => {
          settings.theme = v;
          await plugin.saveSettings();
          this.display();
        });
      });

    new Setting(containerEl).setName(t("settings.actions")).setHeading();
    for (const action of ACTIONS) this.actionRow(containerEl, action);

    new Setting(containerEl).setName(t("settings.yours")).setHeading();

    new Setting(containerEl)
      .setName(t("settings.folder"))
      .setDesc(t("settings.folder.desc"))
      .addText((tx) =>
        tx
          .setPlaceholder("UI Sounds")
          .setValue(settings.userFolder)
          .onChange(async (v) => {
            settings.userFolder = v.trim() || "UI Sounds";
            await plugin.saveSettings();
          }),
      );

    const importSetting = new Setting(containerEl)
      .setName(t("settings.import"))
      .setDesc(t("settings.import.desc", { seconds: MAX_SECONDS }))
      .addButton((b) => b.setButtonText(t("settings.import.button")).onClick(() => this.chooseFile()));
    importSetting.descEl.createDiv({ text: t("settings.rights"), cls: "ui-sounds-rights" });
  }

  private actionRow(containerEl: HTMLElement, action: Action): void {
    const { plugin } = this;
    const { t, settings } = plugin;
    const conf = settings.actions[action];
    let dropdown: DropdownComponent | null = null;
    let reset: ExtraButtonComponent | null = null;

    new Setting(containerEl)
      .setName(t(`action.${action}`))
      .setDesc(t(`action.${action}.desc`))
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
      this.display();
    } catch (e) {
      console.error("UI Sounds: import failed", e);
      new Notice(t("notice.importFailed", { name: file.name }));
    }
  }
}
