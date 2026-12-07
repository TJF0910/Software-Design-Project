import type { Plugin, PluginContext } from '../../src/plugin/Plugin.ts';
import { DirCommand } from './DirCommand.ts';
import type { DirectoryReader } from './DirectoryReader.ts';
import { NodeDirectoryAdapter } from './NodeDirectoryAdapter.ts';

export class DirPlugin implements Plugin {
  public readonly name = '@svgframe/plugin-command-dir';
  private readonly reader: DirectoryReader;

  public constructor(reader: DirectoryReader = new NodeDirectoryAdapter()) {
    this.reader = reader;
  }

  public activate(context: PluginContext): void {
    context.registerCommand({
      name: 'dir',
      usage: 'dir',
      description: 'List files and subdirectories in current working directory',
      category: 'plugin',
      create: (_ctx, args) => new DirCommand(this.reader, args),
    });
  }
}

export default new DirPlugin();
