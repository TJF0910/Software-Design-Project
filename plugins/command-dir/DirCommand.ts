import { Command } from '../../src/command/Command.ts';
import type { DirectoryEntry, DirectoryReader } from './DirectoryReader.ts';

export class DirCommand extends Command {
  private readonly reader: DirectoryReader;
  private readonly args: string[];

  public constructor(reader: DirectoryReader, args: string[]) {
    super();
    this.reader = reader;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 0) {
      throw new Error('usage: dir');
    }
    const cwd = this.reader.getCurrentDirectory();
    const entries = [...this.reader.listEntries(cwd)];

    if (entries.length === 0) {
      return '(empty directory)';
    }

    entries.sort((a: DirectoryEntry, b: DirectoryEntry) => {
      if (a.kind !== b.kind) {
        return a.kind === 'dir' ? -1 : 1;
      }
      if (a.name < b.name) {
        return -1;
      }
      if (a.name > b.name) {
        return 1;
      }
      return 0;
    });

    return entries
      .map((entry) => (entry.kind === 'dir' ? `[DIR]  ${entry.name}` : `[FILE] ${entry.name}`))
      .join('\n');
  }
}
