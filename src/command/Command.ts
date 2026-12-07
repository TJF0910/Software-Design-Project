export abstract class Command {
  public abstract execute(): string;

  public isUndoable(): boolean {
    return false;
  }

  public blocksUndo(): boolean {
    return false;
  }

  public resetsHistory(): boolean {
    return false;
  }
}
