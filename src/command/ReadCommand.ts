import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class ReadCommand extends Command {
  private readonly context: EditorContext;
  private readonly args: string[];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public override resetsHistory(): boolean {
    return true;
  }

  public execute(): string {
    if (this.args.length !== 1) {
      throw new Error('usage: read <file.svg>');
    }
    const filePath = this.args[0];
    const xml = this.context.getStorage().readText(filePath);
    const { document, warnings } = this.context.getParser().parse(xml);
    document.setFilePath(filePath);
    this.context.setDocument(document);
    this.context.emitEvent({ type: 'document-read', document });

    const lines = [...warnings, `read ${filePath} (${document.countElements()} elements)`];
    return lines.join('\n');
  }
}
