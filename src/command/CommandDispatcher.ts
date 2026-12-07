import { CommandTokenizer } from './CommandTokenizer.ts';
import type { EditorContext } from './EditorContext.ts';

export class CommandDispatcher {
  private readonly context: EditorContext;
  private readonly tokenizer: CommandTokenizer;

  public constructor(
    context: EditorContext,
    tokenizer: CommandTokenizer = new CommandTokenizer(),
  ) {
    this.context = context;
    this.tokenizer = tokenizer;
  }

  public executeLine(line: string): string | null {
    const tokens = this.tokenizer.tokenize(line);
    if (tokens.length === 0) {
      return null;
    }

    const [name, ...args] = tokens;
    const definition = this.context.getCommandRegistry().get(name);
    if (!definition) {
      throw new Error(`unknown command: ${name}`);
    }

    const command = definition.create(this.context, args);
    const output = this.context.getHistory().execute(command);
    this.context.emitEvent({
      type: 'command-executed',
      commandName: name,
      isUndoable: command.isUndoable(),
      document: this.context.getDocument(),
    });
    return output;
  }
}
