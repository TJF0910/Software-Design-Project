import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class TreeCommand extends Command {
  private readonly context: EditorContext;
  private readonly args: string[];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length > 1) {
      throw new Error('usage: tree [id]');
    }
    const doc = this.context.requireDocument();
    const decorators = this.context.getTreeDecoratorRegistry().list();
    return doc.formatTree(this.args[0], decorators);
  }
}
