import * as vscode from 'vscode';

export function isSvgFileUri(uri: vscode.Uri): boolean {
  return uri.fsPath.toLowerCase().endsWith('.svg');
}

export class SvgFileDecorationProvider implements vscode.FileDecorationProvider {
  private readonly onDidChangeEmitter = new vscode.EventEmitter<vscode.Uri | vscode.Uri[] | undefined>();
  public readonly onDidChangeFileDecorations = this.onDidChangeEmitter.event;

  public async provideFileDecoration(
    uri: vscode.Uri,
    _token: vscode.CancellationToken,
  ): Promise<vscode.FileDecoration | undefined> {
    if (!isSvgFileUri(uri)) {
      return undefined;
    }

    try {
      const stat = await vscode.workspace.fs.stat(uri);
      if ((stat.type & vscode.FileType.Directory) !== 0) {
        return undefined;
      }
    } catch {
      return undefined;
    }

    return new vscode.FileDecoration('[]', 'SVG Vector Graphic');
  }

  public dispose(): void {
    this.onDidChangeEmitter.dispose();
  }
}
