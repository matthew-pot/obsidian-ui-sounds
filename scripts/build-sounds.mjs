// Pixabay から落とした原本を、プラグインに埋め込む形（モノラル・64kbps の MP3）に書き出す。
// 原本は公開リポジトリに置かない（仕様書「音源の調達とライセンス」）。原本のフォルダを引数で渡す。
//   npm run sounds -- "<原本の親フォルダ>"   例：~/Desktop/UI Sounds（その下にテーマ名のフォルダ）
// デコードには macOS 標準の afconvert を使う（ffmpeg を要らなくするため）。
import { execFileSync } from "child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { Mp3Encoder } from "@breezystack/lamejs";

const KBPS = 64;
const HEAD_DB = -50; // これより小さい先頭は無音とみなして削る（鳴り始めを速くする）
const TAIL_DB = -60; // これより小さい末尾は削る
const PREROLL = 0.005; // 鳴り始めの直前に残す長さ（秒）
const FADE_OUT = 0.08; // 末尾のフェードアウト（秒）

const srcRoot = process.argv[2];
if (!srcRoot) {
  console.error('使い方：npm run sounds -- "<原本の親フォルダ>"');
  process.exit(1);
}

const sources = JSON.parse(readFileSync("sounds/sources.json", "utf8"));
const work = mkdtempSync(join(tmpdir(), "ui-sounds-"));
const credits = [];

try {
  for (const [theme, actions] of Object.entries(sources)) {
    const themeDir = join(srcRoot, theme[0].toUpperCase() + theme.slice(1));
    mkdirSync(join("sounds", theme), { recursive: true });
    for (const [action, info] of Object.entries(actions)) {
      const wav = join(work, `${theme}-${action}.wav`);
      execFileSync("afconvert", ["-f", "WAVE", "-d", "LEF32", "-c", "1", join(themeDir, info.file), wav]);
      const { sampleRate, samples } = readWav(wav);
      const trimmed = trim(samples, sampleRate);
      const mp3 = encode(trimmed, sampleRate);
      const out = join("sounds", theme, `${action}.mp3`);
      writeFileSync(out, mp3);
      console.log(
        `${out}  ${(samples.length / sampleRate).toFixed(2)}s → ${(trimmed.length / sampleRate).toFixed(2)}s, ${(mp3.length / 1024).toFixed(1)}KB`,
      );
      credits.push(`| ${theme} | ${action} | [${info.title}](${info.url}) | ${info.author} | ${info.downloaded} |`);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

writeFileSync(
  "sounds/CREDITS.md",
  [
    "# Sound credits",
    "",
    "All bundled sounds are from Pixabay and used under the [Pixabay Content License](https://pixabay.com/service/license-summary/).",
    "They were converted to mono 64 kbps MP3 and trimmed. The plugin's code license (MIT) does not apply to these sounds.",
    "",
    "| Theme | Action | Sound | Author | Downloaded |",
    "| --- | --- | --- | --- | --- |",
    ...credits,
    "",
  ].join("\n"),
);
console.log("sounds/CREDITS.md を書き出しました");

/** afconvert が書いた 32bit float の WAV を読む。 */
function readWav(path) {
  const b = readFileSync(path);
  let offset = 12;
  let sampleRate = 0;
  while (offset < b.length) {
    const id = b.toString("ascii", offset, offset + 4);
    const size = b.readUInt32LE(offset + 4);
    if (id === "fmt ") sampleRate = b.readUInt32LE(offset + 12);
    if (id === "data") {
      const bytes = b.subarray(offset + 8, offset + 8 + size);
      const samples = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      return { sampleRate, samples };
    }
    offset += 8 + size + (size & 1);
  }
  throw new Error(`WAV のデータが見つかりません：${path}`);
}

/** 先頭と末尾の無音を削り、末尾をフェードアウトする。 */
function trim(samples, sampleRate) {
  const head = 10 ** (HEAD_DB / 20);
  const tail = 10 ** (TAIL_DB / 20);
  let start = samples.findIndex((s) => Math.abs(s) > head);
  if (start < 0) start = 0;
  start = Math.max(0, start - Math.round(PREROLL * sampleRate));
  let end = samples.length;
  while (end > start + 1 && Math.abs(samples[end - 1]) <= tail) end--;
  const out = samples.slice(start, end);
  const fade = Math.min(Math.round(FADE_OUT * sampleRate), Math.floor(out.length / 4));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

function encode(samples, sampleRate) {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const encoder = new Mp3Encoder(1, sampleRate, KBPS);
  const chunks = [];
  for (let i = 0; i < pcm.length; i += 1152) chunks.push(encoder.encodeBuffer(pcm.subarray(i, i + 1152)));
  chunks.push(encoder.flush());
  return Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.length)));
}
