import * as vscode from 'vscode';
import { SvgOutlineParser, type SvgOutlineNode } from './SvgOutlineParser';

export class SvgDocumentSymbolProvider implements vscode.DocumentSymbolProvider {
  private readonly parser: SvgOutlineParser;

  public constructor(parser: SvgOutlineParser = new SvgOutlineParser()) {
    this.parser = parser;
  }

  public provideDocumentSymbols(
    document: vscode.TextDocument,
    _token: vscode.CancellationToken,
  ): vscode.DocumentSymbol[] {
    const nodes = this.parser.parse(document.getText());
    return nodes.map((node) => this.toDocumentSymbol(document, node));
  }

  private toDocumentSymbol(
    document: vscode.TextDocument,
    node: SvgOutlineNode,
  ): vscode.DocumentSymbol {
    const fullRange = new vscode.Range(
      document.positionAt(node.startOffset),
      document.positionAt(node.endOffset),
    );
    const selectionRange = new vscode.Range(
      document.positionAt(node.nameStartOffset),
      document.positionAt(node.nameEndOffset),
    );

    const kind =
      node.tagName === 'svg' || node.tagName === 'g'
        ? vscode.SymbolKind.Namespace
        : vscode.SymbolKind.Object;

    const symbol = new vscode.DocumentSymbol(node.label, node.tagName, kind, fullRange, selectionRange);
    symbol.children = node.children.map((child) => this.toDocumentSymbol(document, child));
    return symbol;
  }
}
