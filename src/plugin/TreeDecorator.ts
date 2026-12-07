import type { Shape } from '../model/Shape.ts';
import type { SvgDocument } from '../model/SvgDocument.ts';

export interface TreeNodeInfo {
  readonly isRoot: boolean;
  readonly shape: Shape | null;
  readonly document: SvgDocument;
}

export interface TreeDecorator {
  readonly name: string;
  decorate(node: TreeNodeInfo): string | null;
}
