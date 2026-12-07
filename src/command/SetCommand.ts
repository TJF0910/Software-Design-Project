import type { AttributeContext, AttributeUndoableEdit } from '../plugin/AttributeHandler.ts';
import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class SetCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private targetId = '';
  private attr = '';
  private previousValue: string | undefined;
  private handlerEdit: AttributeUndoableEdit | null = null;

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

    const attrCtx: AttributeContext = {
      getShape: (shapeId: string) => doc.getShape(shapeId),
    };

    const handler = this.context.getAttributeHandlerRegistry().resolve(shape, attr, attrCtx);
    if (handler) {
      this.targetId = id;
      this.attr = attr;
      this.handlerEdit = handler.apply(shape, attr, value, attrCtx);
      return (
        this.handlerEdit.feedback ??
        `${shape.getType()}#${id} updated: ${attr}=${attr === 'text' || attr === 'label' ? `"${value}"` : value}`
      );
    }

    const prev = shape.getAttribute(attr);
    shape.setAttribute(attr, value);

    this.targetId = id;
    this.attr = attr;
    this.previousValue = prev;
    this.handlerEdit = null;

    const formatted = attr === 'text' ? `"${value}"` : value;
    return `${shape.getType()}#${id} updated: ${attr}=${formatted}`;
  }

  public undo(): string {
    if (this.handlerEdit) {
      this.handlerEdit.undo();
      return (
        this.handlerEdit.undoFeedback ??
        `${this.context.requireDocument().getShape(this.targetId).getType()}#${this.targetId} ${this.attr} restored`
      );
    }

    const doc = this.context.requireDocument();
    const shape = doc.getShape(this.targetId);
    const restoreVal = this.previousValue ?? '';
    shape.setAttribute(this.attr, restoreVal);
    const formatted = this.attr === 'text' ? `"${restoreVal}"` : restoreVal || '(unset)';
    return `${shape.getType()}#${this.targetId} updated: ${this.attr}=${formatted}`;
  }
}
