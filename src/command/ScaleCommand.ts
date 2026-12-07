import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class ScaleCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private targetId = '';
  private factor = 1;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 2) {
      throw new Error('usage: scale <id> <factor>');
    }
    const doc = this.context.requireDocument();
    const id = this.args[0];
    const factor = Number(this.args[1]);
    if (this.args[1].trim() === '' || !Number.isFinite(factor) || factor <= 0) {
      throw new Error('scale factor must be positive');
    }

    const shape = doc.getShape(id);
    shape.scale(factor);
    this.targetId = id;
    this.factor = factor;
    return `${shape.getType()}#${id} scaled by ${factor}`;
  }

  public undo(): string {
    const doc = this.context.requireDocument();
    const shape = doc.getShape(this.targetId);
    shape.scale(1 / this.factor);
    return `${shape.getType()}#${this.targetId} scale reverted`;
  }
}
