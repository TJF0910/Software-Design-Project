import { Command } from '../../src/command/Command.ts';
import type { EditorContext } from '../../src/command/EditorContext.ts';
import type { Shape } from '../../src/model/Shape.ts';

export class StatsCommand extends Command {
  private readonly context: EditorContext;
  private readonly args: string[];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length !== 0) {
      throw new Error('usage: stats');
    }
    const doc = this.context.requireDocument();
    const counts = new Map<string, number>();
    let total = 0;
    let containers = 0;

    const visit = (shapes: readonly Shape[]): void => {
      for (const shape of shapes) {
        if (shape.isContainer()) {
          containers += 1;
          visit(shape.getChildren());
        } else {
          total += 1;
          const type = shape.getType();
          counts.set(type, (counts.get(type) ?? 0) + 1);
        }
      }
    };

    visit(doc.getChildren());

    if (counts.size === 0) {
      return `(total ${total}, containers ${containers})`;
    }

    const parts: string[] = [];
    for (const [type, count] of counts.entries()) {
      parts.push(`${type}: ${count}`);
    }
    parts.push(`(total ${total}, containers ${containers})`);
    return parts.join('  ');
  }
}
