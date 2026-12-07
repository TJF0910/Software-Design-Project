import type { RemovedShapeInfo } from '../model/SvgDocument.ts';
import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class DeleteCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private removed: RemovedShapeInfo | null = null;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 1) {
      throw new Error('usage: delete <id>');
    }
    const doc = this.context.requireDocument();
    const info = doc.removeShape(this.args[0]);
    this.removed = info;
    return `${info.shape.getType()}#${info.shape.getId()} deleted`;
  }

  public undo(): string {
    if (!this.removed) {
      throw new Error('cannot undo unexecuted delete command');
    }
    const doc = this.context.requireDocument();
    const { shape, parent, index } = this.removed;
    doc.insertShapeIntoParent(shape, parent, index);
    return parent
      ? `${shape.getType()}#${shape.getId()} restored into g#${parent.getId()}`
      : `${shape.getType()}#${shape.getId()} restored`;
  }
}
