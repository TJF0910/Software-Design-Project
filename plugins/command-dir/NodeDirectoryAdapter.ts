import * as fs from 'node:fs';
import type { DirectoryEntry, DirectoryReader } from './DirectoryReader.ts';

export class NodeDirectoryAdapter implements DirectoryReader {
  public getCurrentDirectory(): string {
    return process.cwd();
  }

  public listEntries(dirPath: string): DirectoryEntry[] {
    try {
      const dirents = fs.readdirSync(dirPath, { withFileTypes: true });
      const entries: DirectoryEntry[] = [];
      for (const dirent of dirents) {
        if (dirent.name === '.' || dirent.name === '..') {
          continue;
        }
        entries.push({
          name: dirent.name,
          kind: dirent.isDirectory() ? 'dir' : 'file',
        });
      }
      return entries;
    } catch {
      throw new Error(`cannot read directory: ${dirPath}`);
    }
  }
}
