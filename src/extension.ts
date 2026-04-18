/**
 * SPDX-FileCopyrightText: 2026 Denis Glazkov <glazzk.off@mail.ru>
 * SPDX-License-Identifier: ISC
 */

import * as vscode from "vscode";

let decoration: vscode.TextEditorDecorationType | undefined;

function setContext(active: boolean): void {
  vscode.commands.executeCommand("setContext", "code-veil.active", active);
}

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("code-veil.toggle", onToggle),
  );
}

export function deactivate(): void {
  disposeDecoration();
}

function onToggle(): void {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }

  if (decoration) {
    disposeDecoration();
    return;
  }

  const sel = editor.selection;

  if (sel.isEmpty) {
    vscode.window.showInformationMessage(
      "Please select the code block to create the veil.",
    );
    return;
  }

  applyBlur(editor, sel);
}

function getConfig(): { blur: number; opacity: number } {
  const cfg = vscode.workspace.getConfiguration("code-veil");
  return {
    blur: cfg.get<number>("blur", 2),
    opacity: cfg.get<number>("opacity", 0.5),
  };
}

function applyBlur(
  editor: vscode.TextEditor,
  frozenSel: vscode.Selection,
): void {
  const { blur, opacity } = getConfig();
  const css = `none; filter: blur(${blur}px); opacity: ${opacity};`;

  const doc = editor.document;
  const lastLine = doc.lineCount - 1;
  const focusStart = frozenSel.start.line;
  const focusEnd = frozenSel.end.line;

  const ranges: vscode.Range[] = [];

  if (focusStart > 0) {
    ranges.push(
      new vscode.Range(
        new vscode.Position(0, 0),
        new vscode.Position(
          focusStart - 1,
          doc.lineAt(focusStart - 1).text.length,
        ),
      ),
    );
  }

  if (focusEnd < lastLine) {
    ranges.push(
      new vscode.Range(
        new vscode.Position(focusEnd + 1, 0),
        new vscode.Position(lastLine, doc.lineAt(lastLine).text.length),
      ),
    );
  }

  if (ranges.length === 0) {
    vscode.window.showErrorMessage("Nothing to veil outside your selection.");
    return;
  }

  decoration = vscode.window.createTextEditorDecorationType({
    textDecoration: css,
    rangeBehavior: vscode.DecorationRangeBehavior.OpenOpen,
  });

  editor.setDecorations(decoration, ranges);
  setContext(true);
}

function disposeDecoration(): void {
  decoration?.dispose();
  decoration = undefined;
  setContext(false);
}
