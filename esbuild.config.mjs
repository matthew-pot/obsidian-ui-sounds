import esbuild from "esbuild";
import process from "process";

const prod = process.argv[2] === "production";
const once = prod || process.argv[2] === "once";

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/*"],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  // 既定の音は main.js に Base64 の文字列として埋め込む
  loader: { ".mp3": "base64" },
  outfile: "main.js",
  minify: prod,
});

if (once) {
  await context.rebuild();
  process.exit(0);
} else {
  await context.watch();
}
