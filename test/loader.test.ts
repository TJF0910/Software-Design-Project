import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, it } from 'node:test';
import { BuiltinCommandsPlugin } from '../src/builtin/BuiltinCommandsPlugin.ts';
import { BuiltinShapesPlugin } from '../src/builtin/BuiltinShapesPlugin.ts';
import { CommandDispatcher } from '../src/command/CommandDispatcher.ts';
import { PluginHost } from '../src/host/PluginHost.ts';
import { PluginLoader } from '../src/loader/PluginLoader.ts';

function createHost(): PluginHost {
  const host = new PluginHost();
  host.activatePlugin(new BuiltinShapesPlugin());
  host.activatePlugin(new BuiltinCommandsPlugin());
  return host;
}

describe('PluginLoader & Dual Assembly', () => {
  it('handles all 4 failure modes, duplicate registration, invalid config, and rollback', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svg-loader-test-'));

    // 1. No default export
    const noDefaultDir = path.join(tmpDir, 'no-default');
    fs.mkdirSync(noDefaultDir);
    fs.writeFileSync(path.join(noDefaultDir, 'index.mjs'), 'export const x = 1;', 'utf-8');

    // 2. Manifest mismatch (registers 'extra' but declares 'declared-only')
    const mismatchDir = path.join(tmpDir, 'mismatch');
    fs.mkdirSync(mismatchDir);
    fs.writeFileSync(
      path.join(mismatchDir, 'package.json'),
      JSON.stringify({
        name: 'mismatch-plugin',
        type: 'module',
        contributes: { decorators: ['declared-only'] },
      }),
      'utf-8',
    );
    fs.writeFileSync(
      path.join(mismatchDir, 'index.mjs'),
      `export default {
        activate(ctx) {
          ctx.registerTreeDecorator({ name: 'actual-other', decorate: () => null });
        }
      };`,
      'utf-8',
    );

    // 3. Activate throws after registering a decorator -> must rollback!
    const throwsDir = path.join(tmpDir, 'throws');
    fs.mkdirSync(throwsDir);
    fs.writeFileSync(
      path.join(throwsDir, 'index.mjs'),
      `export default {
        name: 'throws-plugin',
        activate(ctx) {
          ctx.registerTreeDecorator({ name: 'should-rollback', decorate: () => null });
          throw new Error('boom');
        }
      };`,
      'utf-8',
    );

    // 4. Duplicate registration
    const dupDir = path.join(tmpDir, 'dup');
    fs.mkdirSync(dupDir);
    fs.writeFileSync(
      path.join(dupDir, 'index.mjs'),
      `export default {
        name: 'dup-plugin',
        activate(ctx) {
          ctx.registerCommand({ name: 'init', usage: 'init', description: 'dup', create: () => { throw new Error(); } });
        }
      };`,
      'utf-8',
    );

    const cfgPath = path.join(tmpDir, 'plugins.config.json');
    fs.writeFileSync(
      cfgPath,
      JSON.stringify({
        plugins: [
          { module: './missing/index.mjs' },
          { module: './no-default/index.mjs' },
          { module: './mismatch/index.mjs' },
          { module: './throws/index.mjs' },
          { module: './dup/index.mjs' },
          { module: './disabled/index.mjs', enabled: false },
        ],
      }),
      'utf-8',
    );

    const host = createHost();
    const loader = new PluginLoader(host);
    const errors = await loader.loadFromConfig(cfgPath);

    assert.equal(errors.length, 5);
    assert.ok(errors[0].startsWith('error: plugin not found: ./missing/index.mjs'));
    assert.ok(errors[1].startsWith('error: plugin has no default export: ./no-default/index.mjs'));
    assert.ok(errors[2].startsWith('error: plugin manifest mismatch: mismatch-plugin'));
    assert.ok(errors[3].startsWith('error: plugin failed to activate: throws-plugin (boom)'));
    assert.ok(errors[4].startsWith('error: duplicate registration: commands/init'));

    // Verify rollback left registries clean
    assert.equal(host.getEditorContext().getTreeDecoratorRegistry().has('actual-other'), false);
    assert.equal(host.getEditorContext().getTreeDecoratorRegistry().has('should-rollback'), false);

    // Invalid config
    const badCfgPath = path.join(tmpDir, 'bad.json');
    fs.writeFileSync(badCfgPath, '{ not valid json', 'utf-8');
    const badErrors = await loader.loadFromConfig(badCfgPath);
    assert.deepEqual(badErrors, ['error: invalid plugin config']);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('produces byte-for-byte identical output between Way A (code) and Way B (config)', async () => {
    const dirMod = await import('../plugins/command-dir/index.ts');
    const statsMod = await import('../plugins/command-stats/index.ts');
    const boxMod = await import('../plugins/shape-box/index.ts');
    const starMod = await import('../plugins/tree-star/index.ts');

    // Way A
    const hostA = createHost();
    hostA.activatePlugin(statsMod.default);
    hostA.activatePlugin(dirMod.default);
    hostA.activatePlugin(boxMod.default);
    hostA.activatePlugin(starMod.default);

    // Way B
    const hostB = createHost();
    const loader = new PluginLoader(hostB);
    const configPath = path.resolve('plugins.config.json');
    const errors = await loader.loadFromConfig(configPath);
    assert.deepEqual(errors, []);

    const script = [
      'init 800 600',
      'create box n1 120 100 160 60 "开始"',
      'create line arrow1 280 130 520 130 black',
      'set n1 fill #f5a623',
      'stats',
      'tree',
      'help',
    ];

    const dA = new CommandDispatcher(hostA.getEditorContext());
    const dB = new CommandDispatcher(hostB.getEditorContext());

    const outA = script.map((line) => dA.executeLine(line)).join('\n');
    const outB = script.map((line) => dB.executeLine(line)).join('\n');

    assert.equal(outA, outB);
  });
});
