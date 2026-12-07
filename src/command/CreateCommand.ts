import type { Shape } from '../model/Shape.ts';
import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class CreateCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private createdShape: Shape | null = null;
  private containerId?: string;

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    const doc = this.context.requireDocument();
    if (this.args.length < 2) {
      throw new Error('usage: create <type> <id> [params...] [in <containerId>]');
    }

    const type = this.args[0];
    const id = this.args[1];
    let rest = this.args.slice(2);
    let containerId: string | undefined;

    if (rest.length >= 2 && rest[rest.length - 2] === 'in') {
      containerId = rest[rest.length - 1];
      rest = rest.slice(0, -2);
    }

    if (doc.hasId(id)) {
      throw new Error(`id already exists: ${id}`);
    }

    if (containerId !== undefined) {
      doc.getContainer(containerId);
    }

    const shape =
      this.createdShape ?? this.context.getShapeRegistry().createFromCli(type, id, rest);
    doc.addShape(shape, containerId);
    this.createdShape = shape;
    this.containerId = containerId;

    return containerId !== undefined
      ? `${type}#${id} created in g#${containerId}`
      : `${type}#${id} created`;
  }

  public undo(): string {
    if (!this.createdShape) {
      throw new Error('cannot undo unexecuted create command');
    }
    const doc = this.context.requireDocument();
    doc.removeShape(this.createdShape.getId());
    return `${this.createdShape.getType()}#${this.createdShape.getId()} removed`;
  }
}
