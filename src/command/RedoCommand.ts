import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class RedoCommand extends Command {
  private readonly context: EditorContext;

  public constructor(context: EditorContext) {
    super();
    this.context = context;
  }

  public execute(): string {
    this.context.requireDocument();
    return this.context.getHistory().redo();
  }
}
