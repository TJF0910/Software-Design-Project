import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class UndoCommand extends Command {
  private readonly context: EditorContext;

  public constructor(context: EditorContext) {
    super();
    this.context = context;
  }

  public execute(): string {
    this.context.requireDocument();
    const out = this.context.getHistory().undo();
    this.context.emitEvent({ type: 'command-undone', document: this.context.getDocument() });
    return out;
  }
}
