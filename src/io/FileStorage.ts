import * as fs from 'node:fs';

export class FileStorage {
  public readText(filePath: string): string {
    try {
      return fs.readFileSync(filePath, 'utf-8');
    } catch {
      throw new Error(`cannot read file: ${filePath}`);
    }
  }

  public writeText(filePath: string, content: string): void {
    try {
      fs.writeFileSync(filePath, content, 'utf-8');
    } catch {
      throw new Error(`cannot write file: ${filePath}`);
    }
  }
}
