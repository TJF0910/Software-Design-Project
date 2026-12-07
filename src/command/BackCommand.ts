import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class BackCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private targetId = '';
  private oldIndex = 0;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 1) {
      throw new Error('usage: back <id>');
    }
    const doc = this.context.requireDocument();
    const id = this.args[0];
    const shape = doc.getShape(id);
    this.oldIndex = doc.moveShapeToBack(id);
    this.targetId = id;
    return `${shape.getType()}#${id} moved to back`;
  }

  public undo(): string {
    const doc = this.context.requireDocument();
    const shape = doc.getShape(this.targetId);
    doc.moveShapeToIndex(this.targetId, this.oldIndex);
    return `${shape.getType()}#${this.targetId} z-order restored`;
  }
}
