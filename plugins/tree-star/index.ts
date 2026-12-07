import type { Plugin, PluginContext } from '../../src/plugin/Plugin.ts';
import { ModifiedStarDecorator } from './ModifiedStarDecorator.ts';

export class TreeStarPlugin implements Plugin {
  public readonly name = '@svgframe/plugin-tree-star';

  public activate(context: PluginContext): void {
    const decorator = new ModifiedStarDecorator();
    context.registerTreeDecorator(decorator);
    context.onEditorEvent((event) => decorator.handleEvent(event));
  }
}

export default new TreeStarPlugin();
