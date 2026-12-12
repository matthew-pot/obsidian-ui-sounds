// esbuild の base64 ローダーで、.mp3 を Base64 の文字列として埋め込む。
declare module "*.mp3" {
  const base64: string;
  export default base64;
}
