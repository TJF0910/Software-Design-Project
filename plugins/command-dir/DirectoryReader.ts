export interface DirectoryEntry {
  readonly name: string;
  readonly kind: 'dir' | 'file';
}

export interface DirectoryReader {
  getCurrentDirectory(): string;
  listEntries(dirPath: string): DirectoryEntry[];
}
