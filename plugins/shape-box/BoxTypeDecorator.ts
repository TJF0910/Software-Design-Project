import type { TreeDecorator, TreeNodeInfo } from '../../src/plugin/TreeDecorator.ts';
import { BoxShape } from './BoxShape.ts';

export class BoxTypeDecorator implements TreeDecorator {
  public readonly name = 'box-type-label';

  public decorate(node: TreeNodeInfo): string | null {
    if (!node.isRoot && node.shape instanceof BoxShape) {
      return '(box)';
    }
    return null;
  }
}
