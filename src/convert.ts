// 持ち込んだ音声の変換（仕様書「ユーザー音源の持ち込み」）。
// 読める形式なら何でも受け取り、モノラル・64kbps の MP3 にして、長さを上限で切る。
// MP3 にするのは、同期先の iPhone・Android を含め、どの端末でも確実に再生できるため。

import { Mp3Encoder } from "@breezystack/lamejs";

export const MAX_SECONDS = 3;
const KBPS = 64;
const FADE_SECONDS = 0.05;

/** lamejs が受け付ける標本化周波数。これ以外は 44100Hz に変換する。 */
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];

export interface Converted {
  data: ArrayBuffer;
  /** 上限で切り詰めたか */
  truncated: boolean;
}

export async function convertToMp3(input: ArrayBuffer): Promise<Converted> {
  const decoded = await decode(input);
  const rate = MP3_RATES.includes(decoded.sampleRate) ? decoded.sampleRate : 44100;
  const truncated = decoded.duration > MAX_SECONDS;
  const length = Math.ceil(Math.min(decoded.duration, MAX_SECONDS) * rate);

  // OfflineAudioContext に流してモノラル化・周波数の変換・切り詰めを一度に行う
  const offline = new OfflineAudioContext(1, length, rate);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start();
  const mono = (await offline.startRendering()).getChannelData(0);

  const fade = Math.round((truncated ? FADE_SECONDS : 0.005) * rate);
  for (let i = 0; i < fade && i < mono.length; i++) mono[mono.length - 1 - i]! *= i / fade;

  return { data: encodeMp3(mono, rate), truncated };
}

async function decode(input: ArrayBuffer): Promise<AudioBuffer> {
  // 変換のためだけの文脈。デコードが済めばすぐ閉じる
  const ctx = new OfflineAudioContext(1, 1, 44100);
  return ctx.decodeAudioData(input);
}

export function encodeMp3(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const encoder = new Mp3Encoder(1, sampleRate, KBPS);
  const chunks: Uint8Array[] = [];
  for (let i = 0; i < pcm.length; i += 1152) chunks.push(encoder.encodeBuffer(pcm.subarray(i, i + 1152)));
  chunks.push(encoder.flush());
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out.buffer;
}
