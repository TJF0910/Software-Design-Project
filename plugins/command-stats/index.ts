import type { Plugin, PluginContext } from '../../src/plugin/Plugin.ts';
import { StatsCommand } from './StatsCommand.ts';

export class StatsPlugin implements Plugin {
  public readonly name = '@svgframe/plugin-command-stats';

  public activate(context: PluginContext): void {
    context.registerCommand({
      name: 'stats',
      usage: 'stats',
      description: 'Show shape and container statistics',
      category: 'plugin',
      create: (ctx, args) => new StatsCommand(ctx, args),
    });
  }
}

export default new StatsPlugin();
