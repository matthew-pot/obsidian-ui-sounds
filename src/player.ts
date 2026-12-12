// 再生。Web Audio で展開済みの音（AudioBuffer）を持っておき、鳴らすたびの展開による遅れを避ける。

export interface Decoded {
  buffer: AudioBuffer;
  /** 先頭の無音を飛ばして再生を始める位置（秒）。MP3 のエンコーダ遅延もここで吸収する。 */
  offset: number;
}

type Loader = (ref: string) => Promise<ArrayBuffer | null>;

export interface PlayOptions {
  interrupt?: boolean;
  isCurrent?: () => boolean;
  detached?: boolean;
  waitMs?: number;
}

const DEFAULT_WAIT_MS = 250;

const SILENCE = 10 ** (-60 / 20);

export class Player {
  private ctx: AudioContext | null = null;
  private readonly cache = new Map<string, Promise<Decoded | null>>();
  private playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

  constructor(private readonly loader: Loader) {}

  context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  /** モバイルの自動再生の制限で止まっていたら、利用者の操作をきっかけに再開する。 */
  resume(): void {
    if (this.ctx?.state === "suspended") void this.ctx.resume().catch(() => undefined);
  }

  /** 展開して手元に置く。失敗したら null（次回また試す）。 */
  load(ref: string): Promise<Decoded | null> {
    let p = this.cache.get(ref);
    if (!p) {
      p = this.decode(ref);
      this.cache.set(ref, p);
      void p.then((d) => {
        if (!d) this.cache.delete(ref);
      });
    }
    return p;
  }

  /** その音の展開を捨てる（元のファイルが変わった・消えたとき）。 */
  forget(ref: string): void {
    this.cache.delete(ref);
  }

  /** 使わなくなった音の展開を捨てて、メモリを空ける。 */
  retain(refs: ReadonlySet<string>): void {
    for (const ref of [...this.cache.keys()]) if (!refs.has(ref)) this.cache.delete(ref);
  }

  /**
   * 鳴らす。
   *   interrupt … 鳴っている音を止めてから鳴らす（優先制御の割り込み、試聴）
   *   isCurrent … false を返したら、待つ間に後の音に割り込まれたので鳴らさない
   *   detached  … 割り込みで止められない音にする（起動音）
   *   waitMs    … 再生が止められているとき（モバイルの自動再生の制限など）に再開を待つ上限
   */
  async play(ref: string, gain: number, opts: PlayOptions = {}): Promise<boolean> {
    if (gain <= 0) return false;
    const d = await this.load(ref);
    if (!d || (opts.isCurrent && !opts.isCurrent())) return false;
    const ctx = this.context();
    // 再開を無期限に待つと、後になって溜まった音がまとめて鳴る。上限を過ぎたら、その音は捨てる
    if (!(await this.ensureRunning(ctx, opts.waitMs ?? DEFAULT_WAIT_MS))) return false;
    if (opts.isCurrent && !opts.isCurrent()) return false;
    if (opts.interrupt) this.stopCurrent();
    const source = ctx.createBufferSource();
    source.buffer = d.buffer;
    const g = ctx.createGain();
    g.gain.value = Math.min(1, gain);
    source.connect(g).connect(ctx.destination);
    source.start(0, d.offset);
    if (opts.detached) return true;
    const entry = { source, gain: g };
    this.playing = entry;
    source.onended = () => {
      if (this.playing === entry) this.playing = null;
    };
    return true;
  }

  private async ensureRunning(ctx: AudioContext, waitMs: number): Promise<boolean> {
    // 関数にして毎回読む（待つ間に状態が変わるので、型の絞り込みを効かせない）
    const running = () => ctx.state === "running";
    if (running()) return true;
    const resumed = ctx.resume().then(
      () => true,
      () => false,
    );
    const timeout = new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), waitMs));
    return (await Promise.race([resumed, timeout])) && running();
  }

  stopCurrent(): void {
    const p = this.playing;
    if (!p || !this.ctx) return;
    // いきなり止めるとプツッと鳴るので、ごく短く絞ってから止める
    const t = this.ctx.currentTime;
    p.gain.gain.setTargetAtTime(0, t, 0.01);
    p.source.stop(t + 0.06);
    this.playing = null;
  }

  close(): void {
    this.cache.clear();
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }

  private async decode(ref: string): Promise<Decoded | null> {
    try {
      const data = await this.loader(ref);
      if (!data) return null;
      const buffer = await this.context().decodeAudioData(data);
      return { buffer, offset: leadingSilence(buffer) };
    } catch (e) {
      console.warn(`UI Sounds: could not decode ${ref}`, e);
      return null;
    }
  }
}

function leadingSilence(buffer: AudioBuffer): number {
  let first = buffer.length;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < first; i++) {
      if (Math.abs(data[i]!) > SILENCE) {
        first = i;
        break;
      }
    }
  }
  if (first >= buffer.length) return 0;
  return Math.max(0, first / buffer.sampleRate - 0.002);
}
