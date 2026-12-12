// 「完了」の検出。編集画面（ライブプレビュー・ソース）では CodeMirror の変更を見て、
// チェックの付いたタスクが増えたら完了とみなす。クリック、コマンド、[x] の打鍵のどれでも拾える。

import type { Text } from "@codemirror/state";
import { EditorView, type ViewUpdate } from "@codemirror/view";

const CHECKED_TASK = /^\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[[xX]\]/;

/** 文書の from〜to の範囲にかかる行のうち、チェックの付いたタスクの数。 */
export function countChecked(doc: Text, from: number, to: number): number {
  let n = 0;
  const last = doc.lineAt(to).number;
  for (let i = doc.lineAt(from).number; i <= last; i++) {
    if (CHECKED_TASK.test(doc.line(i).text)) n++;
  }
  return n;
}

/**
 * 利用者の操作とみなさない変更。
 *   set  … ファイルが外から書き換えられたとき（同期、他のプラグイン、外部エディタ）に Obsidian が付ける
 *   move … ドラッグでの文字列の移動
 */
const NOT_A_COMPLETION = ["set", "input.paste", "move", "undo", "redo"];

/** 変更でチェックの付いたタスクが増えたか。外部からの変更・貼り付け・元に戻す・やり直しは数えない。 */
export function checkedTaskAdded(
  update: Pick<ViewUpdate, "docChanged" | "transactions" | "startState" | "state" | "changes">,
): boolean {
  if (!update.docChanged) return false;
  for (const tr of update.transactions) {
    if (NOT_A_COMPLETION.some((e) => tr.isUserEvent(e))) return false;
  }
  const before = update.startState.doc;
  const after = update.state.doc;
  let added = false;
  update.changes.iterChangedRanges((fromA, toA, fromB, toB) => {
    // ファイルの再読み込み（同期や外部での変更）は文書全体の差し替えになる
    if (fromA === 0 && toA === before.length && before.length > 0) return;
    if (countChecked(after, fromB, toB) > countChecked(before, fromA, toA)) added = true;
  });
  return added;
}

export function checkboxExtension(onComplete: () => void) {
  return EditorView.updateListener.of((update) => {
    if (checkedTaskAdded(update)) onComplete();
  });
}

/** 閲覧画面のチェックボックスにチェックを入れたクリックか。編集画面の分は上の拡張が拾う。 */
export function isReadingViewCheck(target: EventTarget | null): boolean {
  // 別ウィンドウ（ポップアウト）の要素は instanceof HTMLInputElement が偽になるので（1.16.0 より前）、
  // ウィンドウに依らないタグ名で見分ける
  const el = target as Partial<HTMLInputElement> | null;
  if (el?.tagName !== "INPUT") return false;
  const input = el as HTMLInputElement;
  return input.checked && input.matches("input.task-list-item-checkbox") && input.closest(".markdown-source-view") === null;
}
