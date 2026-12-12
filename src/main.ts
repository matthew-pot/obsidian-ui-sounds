// UI Sounds：Obsidian の主要な操作に効果音を付ける。

import { base64ToArrayBuffer, getLanguage, Menu, Platform, Plugin, setIcon, setTooltip, type WorkspaceLeaf } from "obsidian";
import { ACTIONS, type Action, type ArbitratedAction } from "./actions";
import { Arbiter } from "./arbiter";
import { checkboxExtension, isReadingViewCheck } from "./checkbox";
import { createTranslator, type Translate } from "./i18n";
import { Player } from "./player";
import { gainFor, mergeSettings, resolveSound, type UISoundsSettings } from "./settings";
import { UISoundsSettingTab } from "./settings-tab";
import { SoundPanel } from "./sound-panel";
import { parseRef, themeRef, userRef } from "./sound-ref";
import { findTheme } from "./themes";
import { readUserSound } from "./user-sounds";

export default class UISoundsPlugin extends Plugin {
  settings!: UISoundsSettings;
  t!: Translate;
  private player!: Player;
  private readonly arbiter = new Arbiter();
  /** 優先制御で鳴らした音の通し番号。展開を待つ間に割り込まれた音を鳴らさないために使う。 */
  private seq = 0;
  /** この番号より前の音は、割り込まれたので鳴らさない。 */
  private cancelledBefore = 0;
  private panel!: SoundPanel;
  /** 右下（ステータスバー）の音符アイコン。モバイルにはステータスバーが無いので null。 */
  private statusIcon: HTMLElement | null = null;
  /** 最後にアクティブだった中央の領域のタブ。サイドバーから同じタブに戻っただけでは鳴らさないために覚える。 */
  private lastMainLeaf: WorkspaceLeaf | null = null;

  async onload(): Promise<void> {
    this.t = createTranslator(getLanguage());
    this.settings = mergeSettings(await this.loadData());
    this.player = new Player((ref) => this.loadSound(ref));
    this.register(() => this.player.close());
    this.addSettingTab(new UISoundsSettingTab(this));
    this.panel = new SoundPanel(this);
    this.register(() => this.panel.close());
    this.addStatusIcon();
    this.addCommand({
      id: "open-panel",
      name: this.t("panel.open"),
      callback: () => this.panel.toggle(this.statusIcon),
    });
    this.addCommand({
      id: "toggle-mute",
      name: this.t("command.toggleMute"),
      callback: async () => {
        this.settings.muted = !this.settings.muted;
        await this.saveSettings();
      },
    });

    // プラグインを後から有効にしたときは Vault を開いたわけではないので、起動音は鳴らさない
    const isStartup = !this.app.workspace.layoutReady;

    // ファイル作成のイベントは Vault の読み込み時に既存のノートすべてについて起きるので、
    // 画面の準備が終わってから監視を始める
    this.app.workspace.onLayoutReady(() => {
      if (isStartup) this.playStartup();
      this.preload();
      this.watch();
    });
  }

  onunload(): void {
    // 後始末は register したもの（再生、イベント、クリップボードの差し替え）が行う
  }

  /** 保存して、音の先読みと右下のアイコンを更新する。パネル自身の変更では、操作中の部品を壊さないよう描き直さない。 */
  async saveSettings(opts: { fromPanel?: boolean } = {}): Promise<void> {
    await this.saveData(this.settings);
    this.preload();
    this.updateStatusIcon();
    if (!opts.fromPanel) this.panel.refresh();
  }

  openSettings(): void {
    // 設定画面を開く公開 API は無いので、内部の setting を使う（無ければ何もしない）
    const setting = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): void } }).setting;
    setting?.open();
    setting?.openTabById(this.manifest.id);
  }

  // --- 右下の音符アイコン ---

  private addStatusIcon(): void {
    if (Platform.isMobile) return;
    const el = this.addStatusBarItem();
    el.addClass("mod-clickable", "ui-sounds-status");
    el.setAttribute("role", "button");
    setIcon(el, "music");
    this.registerDomEvent(el, "click", () => this.panel.toggle(el));
    // 右クリック：パネルを開かずに、設定画面と消音へ直接行ける
    this.registerDomEvent(el, "contextmenu", (e) => {
      e.preventDefault();
      this.panel.close();
      const menu = new Menu();
      menu.addItem((item) =>
        item
          .setTitle(this.t("menu.settings"))
          .setIcon("settings")
          .onClick(() => this.openSettings()),
      );
      menu.addItem((item) =>
        item
          .setTitle(this.t("settings.mute"))
          .setIcon("volume-x")
          .setChecked(this.settings.muted)
          .onClick(async () => {
            this.settings.muted = !this.settings.muted;
            await this.saveSettings();
          }),
      );
      menu.showAtMouseEvent(e);
    });
    this.statusIcon = el;
    this.updateStatusIcon();
  }

  private updateStatusIcon(): void {
    const el = this.statusIcon;
    if (!el) return;
    el.toggleClass("is-muted", this.settings.muted);
    const label = this.settings.muted ? this.t("panel.tooltipMuted") : this.t("panel.tooltip", { volume: this.settings.volume });
    setTooltip(el, label, { placement: "top" });
    el.setAttribute("aria-label", label);
  }

  /** 設定画面の試聴。消音やオフに関係なく、その操作の音を鳴らす。 */
  async preview(action: Action): Promise<void> {
    this.player.resume();
    await this.player.play(await this.soundFor(action), gainFor(this.settings, action), { interrupt: true, waitMs: 1000 });
  }

  // --- 再生 ---

  private playStartup(): void {
    if (this.settings.muted || !this.settings.actions.startup.enabled) return;
    void this.soundFor("startup").then((ref) =>
      // 他の音の割り込みで切れないようにする。モバイルでは最初のタップまで再生できないので、少し長く待つ
      this.player.play(ref, gainFor(this.settings, "startup"), { detached: true, waitMs: 5000 }),
    );
  }

  /** その操作で鳴らす音。個別に選んだ音が読めない（ファイルが消えたなど）ときは、テーマの音にする。 */
  private async soundFor(action: Action): Promise<string> {
    const ref = resolveSound(this.settings, action);
    if (this.settings.actions[action].sound === null || (await this.player.load(ref))) return ref;
    return themeRef(this.settings.theme, action);
  }

  /** 操作が起きた。優先制御を通して鳴らす。 */
  private trigger(action: ArbitratedAction): void {
    if (this.settings.muted) return;
    // 他のアプリを使っている間に同期などで起きた変更では鳴らさない
    if (!activeDocument.hasFocus()) return;
    // オフの操作も優先制御には参加させる。削除の音をオフにした人に、削除に伴う表示の切り替えの音が鳴らないように
    const decision = this.arbiter.offer(action, performance.now());
    if (decision === "skip" || !this.settings.actions[action].enabled) return;
    const token = ++this.seq;
    if (decision === "interrupt") this.cancelledBefore = token;
    const isCurrent = () => token >= this.cancelledBefore;
    void this.soundFor(action).then((ref) =>
      this.player.play(ref, gainFor(this.settings, action), { interrupt: decision === "interrupt", isCurrent }),
    );
  }

  /** オンの操作の音を展開しておき、鳴らすときの遅れを避ける。使わない音は文字列のまま置く。 */
  private preload(): void {
    const wanted = new Set(ACTIONS.filter((a) => this.settings.actions[a].enabled).map((a) => resolveSound(this.settings, a)));
    this.player.retain(wanted);
    for (const ref of wanted) void this.player.load(ref);
  }

  private async loadSound(ref: string): Promise<ArrayBuffer | null> {
    const parsed = parseRef(ref);
    if (!parsed) return null;
    if (parsed.kind === "theme") return base64ToArrayBuffer(findTheme(parsed.theme).sounds[parsed.action]);
    return readUserSound(this.app, parsed.path);
  }

  // --- 操作の監視 ---

  private watch(): void {
    const { vault, workspace } = this.app;

    this.registerEvent(vault.on("create", () => this.trigger("create")));
    this.registerEvent(
      vault.on("delete", (file) => {
        this.player.forget(userRef(file.path));
        this.trigger("delete");
      }),
    );
    this.registerEvent(
      vault.on("rename", (file, oldPath) => {
        void this.followRename(oldPath, file.path);
        this.trigger("move");
      }),
    );
    // 持ち込んだ音声が差し替えられたら、展開済みの古い音を捨てて読み直す
    this.registerEvent(
      vault.on("modify", (file) => {
        this.player.forget(userRef(file.path));
        this.preload();
      }),
    );

    // 完了：編集画面は CodeMirror の変更、閲覧画面はチェックボックスのクリックで拾う
    this.registerEditorExtension(checkboxExtension(() => this.trigger("complete")));

    // 表示の切り替え：ノートを開く、タブの切り替え。サイドバーの切り替えや、サイドバーから同じタブに
    // 戻っただけのときは含めない
    this.lastMainLeaf = workspace.getMostRecentLeaf();
    this.registerEvent(workspace.on("file-open", () => this.trigger("switch")));
    this.registerEvent(
      workspace.on("active-leaf-change", (leaf) => {
        if (!leaf || !this.isMainArea(leaf) || leaf === this.lastMainLeaf) return;
        this.lastMainLeaf = leaf;
        this.trigger("switch");
      }),
    );

    this.watchWindow(activeWindow);
    this.registerEvent(workspace.on("window-open", (_win, win) => this.watchWindow(win)));
  }

  /** 持ち込んだ音声の名前や場所が変わったら、設定の参照を付け替える。 */
  private async followRename(oldPath: string, newPath: string): Promise<void> {
    const oldRef = userRef(oldPath);
    this.player.forget(oldRef);
    let changed = false;
    for (const a of ACTIONS) {
      if (this.settings.actions[a].sound === oldRef) {
        this.settings.actions[a].sound = userRef(newPath);
        changed = true;
      }
    }
    if (changed) await this.saveSettings();
  }

  /** ウィンドウごとの監視（メインと、ポップアウトした別ウィンドウ）。 */
  private watchWindow(win: Window): void {
    this.watchDocument(win.document);
    // クリップボード：テキストのコピー（copy イベント）に加えて、Obsidian のコマンドによるリンクなどの
    // コピー（navigator.clipboard への書き込み）も拾う
    this.watchClipboardApi(win);
  }

  private watchDocument(doc: Document): void {
    this.registerDomEvent(doc, "click", (e) => {
      if (isReadingViewCheck(e.target)) this.trigger("complete");
    });
    this.registerDomEvent(doc, "copy", () => this.trigger("clipboard"));
    // モバイルの自動再生の制限：最初の操作で再生を許可させる
    this.registerDomEvent(doc, "pointerdown", () => this.player.resume(), { passive: true });
    this.registerDomEvent(doc, "keydown", () => this.player.resume(), { passive: true });
  }

  private watchClipboardApi(win: Window): void {
    const clipboard = win.navigator.clipboard as Clipboard | undefined;
    if (!clipboard) return;
    const notify = () => this.trigger("clipboard");
    for (const name of ["writeText", "write"] as const) {
      // 先に他のプラグインが差し替えていれば、それを生かしたまま重ねる
      const previous = Object.getOwnPropertyDescriptor(clipboard, name);
      const original = clipboard[name].bind(clipboard) as (...args: unknown[]) => Promise<void>;
      const patched = (...args: unknown[]) => {
        notify();
        return original(...args);
      };
      Object.defineProperty(clipboard, name, { value: patched, configurable: true, writable: true });
      this.register(() => {
        // 後から他のプラグインが差し替えていたら、そちらを壊さないよう戻さない
        if (Object.getOwnPropertyDescriptor(clipboard, name)?.value !== patched) return;
        if (previous) Object.defineProperty(clipboard, name, previous);
        else Reflect.deleteProperty(clipboard, name);
      });
    }
  }

  private isMainArea(leaf: WorkspaceLeaf): boolean {
    const root = leaf.getRoot();
    return root !== this.app.workspace.leftSplit && root !== this.app.workspace.rightSplit;
  }
}
