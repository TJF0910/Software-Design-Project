import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class SaveCommand extends Command {
  private readonly context: EditorContext;
  private readonly args: string[];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public override blocksUndo(): boolean {
    return true;
  }

  public execute(): string {
    if (this.args.length > 1) {
      throw new Error('usage: save [file.svg]');
    }
    const doc = this.context.requireDocument();
    const targetPath = this.args[0] ?? doc.getFilePath();
    if (!targetPath) {
      throw new Error('no file path specified. usage: save <file.svg>');
    }

    const xml = this.context.getSerializer().serialize(doc);
    this.context.getStorage().writeText(targetPath, xml);
    doc.setFilePath(targetPath);
    this.context.emitEvent({ type: 'document-saved', document: doc });
    return `saved to ${targetPath} (${doc.countElements()} elements)`;
  }
}
