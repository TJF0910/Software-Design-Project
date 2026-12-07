import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class SetCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private targetId = '';
  private attr = '';
  private newValue = '';
  private previousValue: string | undefined;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 3) {
      throw new Error('usage: set <id> <attr> <value>');
    }
    const doc = this.context.requireDocument();
    const [id, attr, value] = this.args;
    const shape = doc.getShape(id);

    const prev = shape.getAttribute(attr);
    shape.setAttribute(attr, value);

    this.targetId = id;
    this.attr = attr;
    this.newValue = value;
    this.previousValue = prev;

    const formatted = attr === 'text' ? `"${value}"` : value;
    return `${shape.getType()}#${id} updated: ${attr}=${formatted}`;
  }

  public undo(): string {
    const doc = this.context.requireDocument();
    const shape = doc.getShape(this.targetId);
    const restoreVal = this.previousValue ?? '';
    shape.setAttribute(this.attr, restoreVal);
    const formatted = this.attr === 'text' ? `"${restoreVal}"` : restoreVal || '(unset)';
    return `${shape.getType()}#${this.targetId} updated: ${this.attr}=${formatted}`;
  }
}
