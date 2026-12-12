// 同時発生時の優先制御（仕様書「同時発生時の優先制御」）。純粋なロジックで、時刻は外から渡す。
//
// 新規ノートを作ると「作成」の直後に「表示の切り替え」が、削除すると「削除」の直後に
// 隣のノートの「表示の切り替え」が起きる。優先度の高い操作が先に来ることが多いので、
// 来た音はすぐ鳴らして遅れを出さず、間隔の中で後から来た音を次のように扱う。
//   - 優先度が同じか低い：鳴らさない（間隔を延ばす。フォルダ削除のような連続も一音にまとまる）
//   - 優先度が高い：鳴っている音を止めて、そちらを鳴らす

import { PRIORITY, type ArbitratedAction } from "./actions";

/**
 * まとめて扱う間隔の長さ（ミリ秒）。仕様書では未定で、実機で試して決める。
 * 作成→表示の切り替えは数十ミリ秒で続くので、それを確実に含む長さにしている。
 */
export const DEFAULT_WINDOW_MS = 300;

export type Decision = "play" | "interrupt" | "skip";

export class Arbiter {
  private current: { action: ArbitratedAction; until: number } | null = null;

  constructor(private readonly windowMs = DEFAULT_WINDOW_MS) {}

  offer(action: ArbitratedAction, now: number): Decision {
    const cur = this.current;
    if (!cur || now >= cur.until) {
      this.current = { action, until: now + this.windowMs };
      return "play";
    }
    if (PRIORITY[action] < PRIORITY[cur.action]) {
      this.current = { action, until: now + this.windowMs };
      return "interrupt";
    }
    cur.until = now + this.windowMs;
    return "skip";
  }
}
