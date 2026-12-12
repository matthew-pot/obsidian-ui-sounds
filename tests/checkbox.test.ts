import { EditorState, type TransactionSpec } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { checkedTaskAdded } from "../src/checkbox";

function run(doc: string, spec: TransactionSpec): boolean {
  const startState = EditorState.create({ doc });
  const tr = startState.update(spec);
  return checkedTaskAdded({ docChanged: tr.docChanged, transactions: [tr], startState, state: tr.state, changes: tr.changes });
}

const DOC = "# Todo\n- [ ] milk\n- [x] eggs\n";

describe("checkedTaskAdded", () => {
  it("チェックを入れると完了", () => {
    const at = DOC.indexOf("[ ]") + 1;
    expect(run(DOC, { changes: { from: at, to: at + 1, insert: "x" } })).toBe(true);
  });

  it("番号付き・引用内のタスクも拾う", () => {
    const doc = "> 1. [ ] a\n";
    const at = doc.indexOf("[ ]") + 1;
    expect(run(doc, { changes: { from: at, to: at + 1, insert: "X" } })).toBe(true);
  });

  it("チェックを外すのは完了ではない", () => {
    const at = DOC.indexOf("[x]") + 1;
    expect(run(DOC, { changes: { from: at, to: at + 1, insert: " " } })).toBe(false);
  });

  it("チェック済みの行で文字を打つだけなら完了ではない", () => {
    const at = DOC.indexOf("eggs") + 4;
    expect(run(DOC, { changes: { from: at, insert: "!" } })).toBe(false);
  });

  it("貼り付けや文書全体の差し替えは数えない", () => {
    expect(run(DOC, { changes: { from: DOC.length, insert: "- [x] a\n" }, userEvent: "input.paste" })).toBe(false);
    expect(run(DOC, { changes: { from: 0, to: DOC.length, insert: "- [x] a\n- [x] b\n" } })).toBe(false);
  });

  it("外部からのファイル変更（同期など）やドラッグでの移動、元に戻すは数えない", () => {
    const at = DOC.indexOf("[ ]") + 1;
    for (const userEvent of ["set", "move.drop", "undo", "redo"]) {
      expect(run(DOC, { changes: { from: at, to: at + 1, insert: "x" }, userEvent })).toBe(false);
    }
  });

  it("新しい行にチェック済みのタスクを打ち込めば完了", () => {
    expect(run(DOC, { changes: { from: DOC.length, insert: "- [x] bread" }, userEvent: "input.type" })).toBe(true);
  });
});
