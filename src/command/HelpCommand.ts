import { Command } from './Command.ts';
import type { EditorContext } from './EditorContext.ts';

export class HelpCommand extends Command {
  private readonly context: EditorContext;

  public constructor(context: EditorContext) {
    super();
    this.context = context;
  }

  public execute(): string {
    const definitions = this.context.getCommandRegistry().list();
    const lines: string[] = ['Available commands:'];
    for (const def of definitions) {
      const paddedUsage = def.usage.length < 44 ? def.usage.padEnd(44) : `${def.usage}  `;
      lines.push(`  ${paddedUsage}${def.description}`);
    }
    lines.push('  exit / quit                                 Exit the editor');
    return lines.join('\n');
  }
}
