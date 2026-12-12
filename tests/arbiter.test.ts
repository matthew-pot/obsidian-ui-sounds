import { describe, expect, it } from "vitest";
import { Arbiter } from "../src/arbiter";

describe("Arbiter", () => {
  it("鳴らした直後の、優先度の低い音は鳴らさない（作成→表示の切り替え）", () => {
    const a = new Arbiter(300);
    expect(a.offer("create", 0)).toBe("play");
    expect(a.offer("switch", 40)).toBe("skip");
  });

  it("後から来た優先度の高い音は割り込む（表示の切り替え→削除）", () => {
    const a = new Arbiter(300);
    expect(a.offer("switch", 0)).toBe("play");
    expect(a.offer("delete", 20)).toBe("interrupt");
    expect(a.offer("switch", 60)).toBe("skip");
  });

  it("同じ操作の連続は一音にまとめ、間が空けばまた鳴らす", () => {
    const a = new Arbiter(300);
    expect(a.offer("delete", 0)).toBe("play");
    expect(a.offer("delete", 200)).toBe("skip");
    expect(a.offer("delete", 400)).toBe("skip"); // 連続している間は間隔が延びる
    expect(a.offer("delete", 701)).toBe("play");
  });

  it("間隔を過ぎれば優先度に関係なく鳴らす", () => {
    const a = new Arbiter(300);
    expect(a.offer("delete", 0)).toBe("play");
    expect(a.offer("switch", 300)).toBe("play");
  });
});
