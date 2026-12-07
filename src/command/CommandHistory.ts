import type { Command } from './Command.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class CommandHistory {
  private undoStack: UndoableCommand[] = [];
  private redoStack: UndoableCommand[] = [];
  private blockedByIo = false;

  public execute(command: Command): string {
    const output = command.execute();

    if (command instanceof UndoableCommand) {
      this.undoStack.push(command);
      this.redoStack = [];
      this.blockedByIo = false;
    } else if (command.resetsHistory()) {
      this.undoStack = [];
      this.redoStack = [];
      this.blockedByIo = true;
    } else if (command.blocksUndo()) {
      this.blockedByIo = true;
    }

    return output;
  }

  public undo(): string {
    if (this.blockedByIo) {
      throw new Error('undo not allowed after io command');
    }
    const command = this.undoStack.pop();
    if (!command) {
      throw new Error('nothing to undo');
    }
    const output = command.undo();
    this.redoStack.push(command);
    return output;
  }

  public redo(): string {
    if (this.blockedByIo) {
      throw new Error('undo not allowed after io command');
    }
    const command = this.redoStack.pop();
    if (!command) {
      throw new Error('nothing to redo');
    }
    const output = command.execute();
    this.undoStack.push(command);
    return output;
  }
}
