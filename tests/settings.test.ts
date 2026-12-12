import { describe, expect, it } from "vitest";
import { defaultSettings, gainFor, mergeSettings, resolveSound } from "../src/settings";
import { parseRef, themeRef, userRef } from "../src/sound-ref";

describe("settings", () => {
  it("初期状態は表示の切り替えだけオフ", () => {
    const s = defaultSettings();
    expect(s.actions.switch.enabled).toBe(false);
    for (const a of ["create", "delete", "move", "complete", "clipboard", "startup"] as const) {
      expect(s.actions[a].enabled).toBe(true);
    }
  });

  it("保存値を重ね、壊れた値は既定値に戻す", () => {
    const s = mergeSettings({
      volume: 140,
      theme: "nope",
      actions: { create: { enabled: false, sound: "user:a.mp3", volume: 30 }, delete: "x" },
    });
    expect(s.volume).toBe(80);
    expect(s.theme).toBe("standard");
    expect(s.actions.create).toEqual({ enabled: false, sound: "user:a.mp3", volume: 30 });
    expect(s.actions.delete.enabled).toBe(true);
  });

  it("個別の音が無ければテーマの音、あれば個別の音", () => {
    const s = defaultSettings();
    expect(resolveSound(s, "create")).toBe("theme:standard:create");
    s.actions.create.sound = userRef("UI Sounds/pop.mp3");
    expect(resolveSound(s, "create")).toBe("user:UI Sounds/pop.mp3");
  });

  it("音量は全体と操作を掛けて二乗する", () => {
    const s = defaultSettings();
    s.volume = 50;
    s.actions.create.volume = 100;
    expect(gainFor(s, "create")).toBeCloseTo(0.25);
  });

  it("音の参照を読み書きできる", () => {
    expect(parseRef(themeRef("standard", "move"))).toEqual({ kind: "theme", theme: "standard", action: "move" });
    expect(parseRef(userRef("a/b:c.mp3"))).toEqual({ kind: "user", path: "a/b:c.mp3" });
    expect(parseRef("theme:standard:unknown")).toBeNull();
    expect(parseRef("user:")).toBeNull();
  });
});
