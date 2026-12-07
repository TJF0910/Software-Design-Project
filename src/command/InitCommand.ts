import { SvgDocument } from '../model/SvgDocument.ts';
import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class InitCommand extends Command {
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
    if (this.args.length !== 0 && this.args.length !== 2) {
      throw new Error('usage: init [width] [height]');
    }
    let width = 800;
    let height = 600;
    if (this.args.length === 2) {
      width = Number(this.args[0]);
      height = Number(this.args[1]);
      if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
        throw new Error('canvas width and height must be positive numbers');
      }
    }
    const doc = new SvgDocument(width, height);
    this.context.setDocument(doc);
    this.context.emitEvent({ type: 'document-init', document: doc });
    return `canvas ${width}x${height} created`;
  }
}
