import { Command } from './Command.ts';

export abstract class UndoableCommand extends Command {
  public override isUndoable(): boolean {
    return true;
  }

  public abstract undo(): string;
}
