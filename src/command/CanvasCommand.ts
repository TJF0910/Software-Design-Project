import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class CanvasCommand extends Command {
  private readonly context: EditorContext;
  private readonly args: string[];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public override blocksUndo(): boolean {
    return this.args.length === 2;
  }

  public execute(): string {
    const doc = this.context.requireDocument();
    if (this.args.length === 0) {
      return `canvas ${doc.getWidth()}x${doc.getHeight()}`;
    }
    if (this.args.length === 2) {
      const w = Number(this.args[0]);
      const h = Number(this.args[1]);
      doc.setSize(w, h);
      return `canvas ${w}x${h} updated`;
    }
    throw new Error('usage: canvas [width] [height]');
  }
}
