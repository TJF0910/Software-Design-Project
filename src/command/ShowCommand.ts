import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class ShowCommand extends Command {
  private readonly context: EditorContext;
  private readonly args: string[];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 1) {
      throw new Error('usage: show <id>');
    }
    const doc = this.context.requireDocument();
    const shape = doc.getShape(this.args[0]);
    return shape.formatShow();
  }
}
