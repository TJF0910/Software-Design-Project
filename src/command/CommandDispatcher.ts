import { AddToCommand } from './AddToCommand.ts';
import { BackCommand } from './BackCommand.ts';
import { CanvasCommand } from './CanvasCommand.ts';
import type { Command } from './Command.ts';
import { CommandTokenizer } from './CommandTokenizer.ts';
import { CreateCommand } from './CreateCommand.ts';
import { DeleteCommand } from './DeleteCommand.ts';
import type { EditorContext } from './EditorContext.ts';
import { FrontCommand } from './FrontCommand.ts';
import { GroupCommand } from './GroupCommand.ts';
import { HelpCommand } from './HelpCommand.ts';
import { InitCommand } from './InitCommand.ts';
import { MoveCommand } from './MoveCommand.ts';
import { ReadCommand } from './ReadCommand.ts';
import { RedoCommand } from './RedoCommand.ts';
import { SaveCommand } from './SaveCommand.ts';
import { ScaleCommand } from './ScaleCommand.ts';
import { SetCommand } from './SetCommand.ts';
import { ShowCommand } from './ShowCommand.ts';
import { TreeCommand } from './TreeCommand.ts';
import { UndoCommand } from './UndoCommand.ts';
import { UngroupCommand } from './UngroupCommand.ts';

type CommandBuilder = (args: string[]) => Command;

export class CommandDispatcher {
  private readonly context: EditorContext;
  private readonly tokenizer: CommandTokenizer;
  private readonly builders: Map<string, CommandBuilder>;

  public constructor(
    context: EditorContext,
    tokenizer: CommandTokenizer = new CommandTokenizer(),
  ) {
    this.context = context;
    this.tokenizer = tokenizer;
    this.builders = new Map<string, CommandBuilder>([
      ['init', (args) => new InitCommand(this.context, args)],
      ['read', (args) => new ReadCommand(this.context, args)],
      ['save', (args) => new SaveCommand(this.context, args)],
      ['canvas', (args) => new CanvasCommand(this.context, args)],
      ['create', (args) => new CreateCommand(this.context, args)],
      ['delete', (args) => new DeleteCommand(this.context, args)],
      ['move', (args) => new MoveCommand(this.context, args)],
      ['scale', (args) => new ScaleCommand(this.context, args)],
      ['set', (args) => new SetCommand(this.context, args)],
      ['group', (args) => new GroupCommand(this.context, args)],
      ['ungroup', (args) => new UngroupCommand(this.context, args)],
      ['addto', (args) => new AddToCommand(this.context, args)],
      ['front', (args) => new FrontCommand(this.context, args)],
      ['back', (args) => new BackCommand(this.context, args)],
      ['tree', (args) => new TreeCommand(this.context, args)],
      ['show', (args) => new ShowCommand(this.context, args)],
      ['help', () => new HelpCommand()],
      ['undo', () => new UndoCommand(this.context)],
      ['redo', () => new RedoCommand(this.context)],
    ]);
  }

  public executeLine(line: string): string | null {
    const tokens = this.tokenizer.tokenize(line);
    if (tokens.length === 0) {
      return null;
    }

    const [name, ...args] = tokens;
    const builder = this.builders.get(name);
    if (!builder) {
      throw new Error(`unknown command: ${name}`);
    }

    const command = builder(args);
    return this.context.getHistory().execute(command);
  }
}
