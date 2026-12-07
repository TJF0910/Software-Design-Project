import * as vscode from 'vscode';
import { SvgDocumentSymbolProvider } from './SvgDocumentSymbolProvider';
import { SvgFileDecorationProvider } from './SvgFileDecorationProvider';

export function activate(context: vscode.ExtensionContext): void {
  const decorationProvider = new SvgFileDecorationProvider();
  const symbolProvider = new SvgDocumentSymbolProvider();

  context.subscriptions.push(
    decorationProvider,
    vscode.window.registerFileDecorationProvider(decorationProvider),
    vscode.languages.registerDocumentSymbolProvider(
      [
        { scheme: 'file', pattern: '**/*.svg' },
        { scheme: 'untitled', pattern: '**/*.svg' },
      ],
      symbolProvider,
    ),
  );
}

export function deactivate(): void {
  // All disposables are registered in context.subscriptions.
}
