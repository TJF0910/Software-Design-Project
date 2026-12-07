import dirPlugin from '../../plugins/command-dir/index.ts';
import statsPlugin from '../../plugins/command-stats/index.ts';
import boxPlugin from '../../plugins/shape-box/index.ts';
import treeStarPlugin from '../../plugins/tree-star/index.ts';
import { BuiltinCommandsPlugin } from '../builtin/BuiltinCommandsPlugin.ts';
import { BuiltinShapesPlugin } from '../builtin/BuiltinShapesPlugin.ts';
import { CommandDispatcher } from '../command/CommandDispatcher.ts';
import { PluginHost } from '../host/PluginHost.ts';
import { Repl } from './Repl.ts';

function main(): void {
  const host = new PluginHost();
  host.activatePlugin(new BuiltinShapesPlugin());
  host.activatePlugin(new BuiltinCommandsPlugin());
  host.activatePlugin(statsPlugin);
  host.activatePlugin(dirPlugin);
  host.activatePlugin(boxPlugin);
  host.activatePlugin(treeStarPlugin);

  const dispatcher = new CommandDispatcher(host.getEditorContext());
  const repl = new Repl(dispatcher);
  repl.start();
}

main();
