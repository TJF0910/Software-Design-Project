import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class MoveCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private targetId = '';
  private dx = 0;
  private dy = 0;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 3) {
      throw new Error('usage: move <id> <dx> <dy>');
    }
    const doc = this.context.requireDocument();
    const id = this.args[0];
    const dx = Number(this.args[1]);
    const dy = Number(this.args[2]);
    if (
      this.args[1].trim() === '' ||
      this.args[2].trim() === '' ||
      !Number.isFinite(dx) ||
      !Number.isFinite(dy)
    ) {
      throw new Error('dx and dy must be valid numbers');
    }

    const shape = doc.getShape(id);
    shape.move(dx, dy);
    this.targetId = id;
    this.dx = dx;
    this.dy = dy;
    return shape.getMoveFeedback(dx, dy);
  }

  public undo(): string {
    const doc = this.context.requireDocument();
    const shape = doc.getShape(this.targetId);
    shape.move(-this.dx, -this.dy);
    return shape.getUndoMoveFeedback(this.dx, this.dy);
  }
}
