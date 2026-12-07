import { BuiltinCommandsPlugin } from '../builtin/BuiltinCommandsPlugin.ts';
import { BuiltinShapesPlugin } from '../builtin/BuiltinShapesPlugin.ts';
import { CommandDispatcher } from '../command/CommandDispatcher.ts';
import { PluginHost } from '../host/PluginHost.ts';
import { PluginLoader } from '../loader/PluginLoader.ts';
import { Repl } from './Repl.ts';

function parseConfigArg(argv: string[]): string | undefined {
  const idx = argv.indexOf('--config');
  if (idx !== -1 && idx + 1 < argv.length) {
    return argv[idx + 1];
  }
  return undefined;
}

async function main(): Promise<void> {
  const host = new PluginHost();
  host.activatePlugin(new BuiltinShapesPlugin());
  host.activatePlugin(new BuiltinCommandsPlugin());

  const configPath = parseConfigArg(process.argv.slice(2));
  if (configPath) {
    const loader = new PluginLoader(host);
    const errors = await loader.loadFromConfig(configPath);
    for (const err of errors) {
      process.stdout.write(`${err}\n`);
    }
  }

  const dispatcher = new CommandDispatcher(host.getEditorContext());
  const repl = new Repl(dispatcher);
  repl.start();
}

void main();
