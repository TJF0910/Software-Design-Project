import { GroupShape } from '../model/GroupShape.ts';
import type { Shape } from '../model/Shape.ts';
import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class UngroupCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private groupShape: GroupShape | null = null;
  private parentGroup: GroupShape | null = null;
  private groupIndex = 0;
  private promotedChildren: Shape[] = [];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 1) {
      throw new Error('usage: ungroup <gid>');
    }
    const doc = this.context.requireDocument();
    const gid = this.args[0];
    const shape = doc.getShape(gid);

    if (!(shape instanceof GroupShape)) {
      throw new Error(`not a container: ${gid}`);
    }

    if (shape.isComposite()) {
      throw new Error(`cannot ungroup composite shape: ${gid}`);
    }

    const parent = shape.getParent();
    if (parent === null) {
      throw new Error(`cannot ungroup top-level container: ${gid}`);
    }

    const parentGroup = parent instanceof GroupShape ? parent : null;
    const removed = doc.removeShape(gid);
    const children = [...shape.getChildren()];

    for (const child of children) {
      shape.removeChild(child);
    }

    for (let i = 0; i < children.length; i += 1) {
      doc.insertShapeIntoParent(children[i], parentGroup, removed.index + i);
    }

    this.groupShape = shape;
    this.parentGroup = parentGroup;
    this.groupIndex = removed.index;
    this.promotedChildren = children;

    return `g#${gid} ungrouped (${children.length} children promoted)`;
  }

  public undo(): string {
    if (!this.groupShape) {
      throw new Error('cannot undo unexecuted ungroup command');
    }
    const doc = this.context.requireDocument();
    for (const child of this.promotedChildren) {
      doc.removeShape(child.getId());
      this.groupShape.addChild(child);
    }
    doc.insertShapeIntoParent(this.groupShape, this.parentGroup, this.groupIndex);
    return `g#${this.groupShape.getId()} restored`;
  }
}
