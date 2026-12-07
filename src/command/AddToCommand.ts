import { GroupShape } from '../model/GroupShape.ts';
import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class AddToCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private shapeId = '';
  private targetGroupId = '';
  private oldParent: GroupShape | null = null;
  private oldIndex = 0;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 2) {
      throw new Error('usage: addto <gid> <id>');
    }
    const doc = this.context.requireDocument();
    const [gid, id] = this.args;
    const targetGroup = doc.getContainer(gid);
    const shape = doc.getShape(id);

    if (shape === targetGroup || (shape instanceof GroupShape && shape.containsDescendant(targetGroup))) {
      throw new Error(`cannot group a container into its own descendant: ${id}`);
    }

    const removed = doc.removeShape(id);
    doc.insertShapeIntoParent(removed.shape, targetGroup);

    this.shapeId = id;
    this.targetGroupId = gid;
    this.oldParent = removed.parent;
    this.oldIndex = removed.index;

    return `${shape.getType()}#${id} added to g#${gid}`;
  }

  public undo(): string {
    const doc = this.context.requireDocument();
    const removed = doc.removeShape(this.shapeId);
    doc.insertShapeIntoParent(removed.shape, this.oldParent, this.oldIndex);
    return `${removed.shape.getType()}#${this.shapeId} moved back from g#${this.targetGroupId}`;
  }
}
