// 右下の音符アイコンから開く小さなパネル。消音・音量・テーマ・操作ごとの音をその場で変えられる。

import { ButtonComponent, DropdownComponent, setIcon, SliderComponent, ToggleComponent } from "obsidian";
import { ACTIONS } from "./actions";
import type UISoundsPlugin from "./main";
import { fillSoundOptions } from "./sound-options";
import { THEMES } from "./themes";

export class SoundPanel {
  private el: HTMLElement | null = null;
  private cleanup: (() => void)[] = [];

  constructor(private readonly plugin: UISoundsPlugin) {}

  get isOpen(): boolean {
    return this.el !== null;
  }

  toggle(anchor: HTMLElement | null): void {
    if (this.el) this.close();
    else this.open(anchor);
  }

  open(anchor: HTMLElement | null): void {
    this.close();
    const doc = anchor?.doc ?? activeDocument;
    const el = doc.body.createDiv({ cls: "ui-sounds-panel" });
    this.el = el;
    this.render(el);
    this.place(el, anchor);

    // 外側のクリックと Esc で閉じる。開いたクリック自体で閉じないよう、次の周回から見る
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && (el.contains(target) || anchor?.contains(target))) return;
      this.close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") this.close();
    };
    const timer = window.setTimeout(() => doc.addEventListener("pointerdown", onPointer, true));
    doc.addEventListener("keydown", onKey, true);
    this.cleanup.push(() => {
      window.clearTimeout(timer);
      doc.removeEventListener("pointerdown", onPointer, true);
      doc.removeEventListener("keydown", onKey, true);
    });
  }

  close(): void {
    for (const f of this.cleanup.splice(0)) f();
    this.el?.remove();
    this.el = null;
  }

  /** 設定画面などで値が変わったら、開いていれば描き直す。 */
  refresh(): void {
    if (this.el) {
      this.el.empty();
      this.render(this.el);
    }
  }

  private render(el: HTMLElement): void {
    const { plugin } = this;
    const { t, settings } = plugin;

    const header = el.createDiv({ cls: "ui-sounds-panel-header" });
    header.createDiv({ cls: "ui-sounds-panel-title", text: "UI Sounds" });
    const gear = header.createDiv({ cls: "clickable-icon", attr: { "aria-label": t("menu.settings"), role: "button" } });
    setIcon(gear, "settings");
    gear.addEventListener("click", () => {
      this.close();
      plugin.openSettings();
    });

    const row = (label: string) => {
      const r = el.createDiv({ cls: "ui-sounds-panel-row" });
      r.createSpan({ cls: "ui-sounds-panel-label", text: label });
      return r.createDiv({ cls: "ui-sounds-panel-control" });
    };

    new ToggleComponent(row(t("settings.mute")))
      .setValue(settings.muted)
      .onChange(async (v) => {
        settings.muted = v;
        await plugin.saveSettings({ fromPanel: true });
      });

    const slider = new SliderComponent(row(t("settings.volume")))
      .setLimits(0, 100, 5)
      .setValue(settings.volume)
      .onChange(async (v) => {
        settings.volume = v;
        await plugin.saveSettings({ fromPanel: true });
      });
    slider.sliderEl.setAttribute("aria-label", t("settings.volume"));

    const theme = new DropdownComponent(row(t("settings.theme")));
    for (const th of THEMES) theme.addOption(th.id, th.name);
    theme.setValue(settings.theme).onChange(async (v) => {
      settings.theme = v;
      await plugin.saveSettings({ fromPanel: true });
      this.refresh();
    });

    el.createDiv({ cls: "ui-sounds-panel-heading", text: t("panel.sounds") });
    for (const action of ACTIONS) {
      const conf = settings.actions[action];
      const r = el.createDiv({ cls: "ui-sounds-panel-row" });
      if (!conf.enabled) r.addClass("is-off");
      r.createSpan({ cls: "ui-sounds-panel-label", text: t(`action.${action}`) });
      const control = r.createDiv({ cls: "ui-sounds-panel-control" });
      const d = new DropdownComponent(control);
      d.selectEl.setAttribute("aria-label", `${t(`action.${action}`)}: ${t("settings.sound")}`);
      fillSoundOptions(plugin, d, action);
      d.onChange(async (v) => {
        conf.sound = v === "" ? null : v;
        await plugin.saveSettings({ fromPanel: true });
        void plugin.preview(action);
      });
      const play = control.createDiv({ cls: "clickable-icon", attr: { "aria-label": t("settings.preview") } });
      play.setAttribute("role", "button");
      setIcon(play, "play");
      play.addEventListener("click", () => void plugin.preview(action));
    }

    new ButtonComponent(el.createDiv({ cls: "ui-sounds-panel-footer" }))
      .setButtonText(t("panel.allSettings"))
      .onClick(() => {
        this.close();
        plugin.openSettings();
      });
  }

  /** アイコンの真上、右端をそろえて開く。アイコンが無ければ（モバイル）画面の右下。 */
  private place(el: HTMLElement, anchor: HTMLElement | null): void {
    const win = el.win;
    if (!anchor || anchor.offsetParent === null) {
      el.addClass("is-floating");
      return;
    }
    const rect = anchor.getBoundingClientRect();
    el.setCssProps({
      "--ui-sounds-panel-right": `${Math.max(8, win.innerWidth - rect.right)}px`,
      "--ui-sounds-panel-bottom": `${win.innerHeight - rect.top + 6}px`,
    });
  }
}
