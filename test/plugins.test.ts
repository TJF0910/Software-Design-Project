import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, it } from 'node:test';
import { DirPlugin } from '../plugins/command-dir/index.ts';
import type { DirectoryEntry, DirectoryReader } from '../plugins/command-dir/DirectoryReader.ts';
import { NodeDirectoryAdapter } from '../plugins/command-dir/NodeDirectoryAdapter.ts';
import statsPlugin from '../plugins/command-stats/index.ts';
import boxPlugin from '../plugins/shape-box/index.ts';
import treeStarPlugin from '../plugins/tree-star/index.ts';
import { BuiltinCommandsPlugin } from '../src/builtin/BuiltinCommandsPlugin.ts';
import { BuiltinShapesPlugin } from '../src/builtin/BuiltinShapesPlugin.ts';
import { CommandDispatcher } from '../src/command/CommandDispatcher.ts';
import { PluginHost } from '../src/host/PluginHost.ts';
import type { Plugin } from '../src/plugin/Plugin.ts';

function createBaseHost(): PluginHost {
  const host = new PluginHost();
  host.activatePlugin(new BuiltinShapesPlugin());
  host.activatePlugin(new BuiltinCommandsPlugin());
  return host;
}

describe('Phase 2 Plugins', () => {
  it('stats plugin counts leaves DFS and containers excluding root svg', () => {
    const host = createBaseHost();
    host.activatePlugin(statsPlugin);
    const dispatcher = new CommandDispatcher(host.getEditorContext());

    assert.ok(dispatcher.executeLine('help')?.includes('stats'));
    dispatcher.executeLine('init 800 600');
    assert.equal(dispatcher.executeLine('stats'), '(total 0, containers 0)');

    dispatcher.executeLine('create rect r1 0 0 10 10');
    dispatcher.executeLine('create g g1');
    dispatcher.executeLine('create circle c1 5 5 5 in g1');
    dispatcher.executeLine('create rect r2 0 0 5 5 in g1');
    dispatcher.executeLine('create text t1 1 1 "hi"');

    assert.equal(
      dispatcher.executeLine('stats'),
      'rect: 2  circle: 1  text: 1  (total 4, containers 1)',
    );
  });

  it('dir plugin works with test double for sorting, hidden files, empty dir, and errors', () => {
    class MockDirectoryReader implements DirectoryReader {
      public entries: DirectoryEntry[] = [];
      public shouldFail = false;
      public cwd = '/mock/cwd';

      public getCurrentDirectory(): string {
        return this.cwd;
      }

      public listEntries(dirPath: string): DirectoryEntry[] {
        if (this.shouldFail) {
          throw new Error(`cannot read directory: ${dirPath}`);
        }
        return this.entries;
      }
    }

    const mock = new MockDirectoryReader();
    const host = createBaseHost();
    host.activatePlugin(new DirPlugin(mock));
    const dispatcher = new CommandDispatcher(host.getEditorContext());

    // Works without SVG document
    mock.entries = [];
    assert.equal(dispatcher.executeLine('dir'), '(empty directory)');

    mock.entries = [
      { name: 'z.txt', kind: 'file' },
      { name: '.hidden', kind: 'file' },
      { name: 'plugins', kind: 'dir' },
      { name: 'docs', kind: 'dir' },
      { name: '.git', kind: 'dir' },
    ];
    assert.equal(
      dispatcher.executeLine('dir'),
      ['[DIR]  .git', '[DIR]  docs', '[DIR]  plugins', '[FILE] .hidden', '[FILE] z.txt'].join('\n'),
    );

    mock.shouldFail = true;
    assert.throws(() => dispatcher.executeLine('dir'), /cannot read directory: \/mock\/cwd/);

    // Does not affect undo/redo history
    dispatcher.executeLine('init 100 100');
    dispatcher.executeLine('create rect r1 0 0 10 10');
    mock.shouldFail = false;
    mock.entries = [];
    assert.equal(dispatcher.executeLine('dir'), '(empty directory)');
    assert.equal(dispatcher.executeLine('undo'), 'rect#r1 removed');
  });

  it('dir plugin works with real NodeDirectoryAdapter on a temp directory', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svg-dir-test-'));
    fs.mkdirSync(path.join(tmpDir, 'sub'));
    fs.writeFileSync(path.join(tmpDir, 'a.svg'), '<svg/>', 'utf-8');

    const adapter = new NodeDirectoryAdapter();
    const entries = adapter.listEntries(tmpDir);
    assert.equal(entries.length, 2);
    assert.ok(entries.some((e) => e.name === 'sub' && e.kind === 'dir'));
    assert.ok(entries.some((e) => e.name === 'a.svg' && e.kind === 'file'));

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('box plugin reproduces Phase 1 §6.1 Version B and protects invariants', () => {
    const host = createBaseHost();
    host.activatePlugin(boxPlugin);
    host.activatePlugin(statsPlugin);
    const dispatcher = new CommandDispatcher(host.getEditorContext());

    dispatcher.executeLine('init 800 600');
    dispatcher.executeLine('create box n1 120 100 160 60 "开始"');
    dispatcher.executeLine('create box n2 520 100 160 60 "处理数据"');
    dispatcher.executeLine('create line arrow1 280 130 520 130 black');
    dispatcher.executeLine('group flowchart n1 n2 arrow1');

    assert.equal(dispatcher.executeLine('move n2 0 100'), 'box#n2 moved by (0,100)');
    assert.equal(dispatcher.executeLine('undo'), 'box#n2 moved back by (0,-100)');
    assert.equal(dispatcher.executeLine('set n2 fill #f5a623'), 'box#n2 fill propagated to n2-rect');
    assert.equal(
      dispatcher.executeLine('set n2 label "处理数据 v2"'),
      'box#n2 label updated: "处理数据 v2"',
    );
    assert.equal(dispatcher.executeLine('undo'), 'box#n2 label restored: "处理数据"');
    assert.equal(dispatcher.executeLine('redo'), 'box#n2 label updated: "处理数据 v2"');

    // stats counts box as container and its internal leaves
    assert.equal(
      dispatcher.executeLine('stats'),
      'rect: 2  text: 2  line: 1  (total 5, containers 3)',
    );

    // Invariants
    assert.throws(() => dispatcher.executeLine('ungroup n1'), /cannot ungroup composite shape: n1/);
    assert.throws(
      () => dispatcher.executeLine('delete n1-rect'),
      /cannot modify internal part of composite shape: n1-rect/,
    );

    // Atomic create failure on child id collision
    dispatcher.executeLine('create rect clash-rect 0 0 10 10');
    assert.throws(
      () => dispatcher.executeLine('create box clash 0 0 10 10 "X"'),
      /id already exists: clash-rect/,
    );
    assert.throws(() => dispatcher.executeLine('show clash'), /no such shape: clash/);
  });

  it('box serializes with data-kind="box" and degrades to g when plugin is absent', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svg-box-rt-'));
    const filePath = path.join(tmpDir, 'box.svg');

    const hostWithBox = createBaseHost();
    hostWithBox.activatePlugin(boxPlugin);
    const d1 = new CommandDispatcher(hostWithBox.getEditorContext());
    d1.executeLine('init 400 200');
    d1.executeLine('create box n1 10 20 100 50 "Hi"');
    d1.executeLine(`save "${filePath}"`);

    // Read back with box plugin -> still box
    const hostWithBox2 = createBaseHost();
    hostWithBox2.activatePlugin(boxPlugin);
    const d2 = new CommandDispatcher(hostWithBox2.getEditorContext());
    d2.executeLine(`read "${filePath}"`);
    assert.ok(d2.executeLine('tree')?.includes('g#n1 (box)'));

    // Read back WITHOUT box plugin -> degrades to g
    const hostNoBox = createBaseHost();
    const d3 = new CommandDispatcher(hostNoBox.getEditorContext());
    d3.executeLine(`read "${filePath}"`);
    const treeNoBox = d3.executeLine('tree') ?? '';
    assert.ok(treeNoBox.includes('g#n1'));
    assert.ok(!treeNoBox.includes('(box)'));

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('AttributeHandler handles conflict and rollback on error', () => {
    const host = createBaseHost();
    const failingPlugin: Plugin = {
      name: 'failing-attr',
      activate(ctx) {
        ctx.registerAttributeHandler({
          name: 'failing-handler',
          priority: 5,
          handles: (shape, attr) => shape.getType() === 'rect' && attr === 'fill',
          apply: () => {
            throw new Error('simulated attr failure');
          },
        });
      },
    };
    host.activatePlugin(failingPlugin);
    const dispatcher = new CommandDispatcher(host.getEditorContext());
    dispatcher.executeLine('init 200 200');
    dispatcher.executeLine('create rect r1 0 0 10 10 red');

    assert.throws(() => dispatcher.executeLine('set r1 fill blue'), /simulated attr failure/);
    assert.equal(host.getEditorContext().requireDocument().getShape('r1').getAttribute('fill'), 'red');
    // Undo should still undo 'create rect r1', not the failed 'set'
    assert.equal(dispatcher.executeLine('undo'), 'rect#r1 removed');
    dispatcher.executeLine('redo');

    // Conflicting same-priority handler
    host.activatePlugin({
      name: 'conflict-attr',
      activate(ctx) {
        ctx.registerAttributeHandler({
          name: 'conflict-handler',
          priority: 5,
          handles: (shape, attr) => shape.getType() === 'rect' && attr === 'fill',
          apply: () => ({ undo: () => {}, redo: () => {} }),
        });
      },
    });
    assert.throws(
      () => dispatcher.executeLine('set r1 fill green'),
      /conflicting attribute handlers/,
    );
  });

  it('modified-star tracks dirty state across edit, save, edit, undo to save point, and coexists with (box)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svg-star-test-'));
    const filePath = path.join(tmpDir, 'star.svg');

    const host = createBaseHost();
    host.activatePlugin(boxPlugin);
    host.activatePlugin(treeStarPlugin);
    const dispatcher = new CommandDispatcher(host.getEditorContext());

    dispatcher.executeLine('init 800 600');
    assert.ok(!(dispatcher.executeLine('tree') ?? '').includes('*'));

    dispatcher.executeLine('create box n1 120 100 160 60 "开始"');
    const afterCreate = dispatcher.executeLine('tree') ?? '';
    assert.ok(afterCreate.includes('svg (800x600) *'));
    assert.ok(afterCreate.includes('g#n1 (box) *'));

    dispatcher.executeLine(`save "${filePath}"`);
    const afterSave = dispatcher.executeLine('tree') ?? '';
    assert.ok(!afterSave.includes('*'));
    assert.ok(afterSave.includes('g#n1 (box)'));

    dispatcher.executeLine('set n1 fill #f5a623');
    const afterEdit = dispatcher.executeLine('tree') ?? '';
    assert.ok(afterEdit.includes('svg (800x600) *'));
    assert.ok(afterEdit.includes('rect#n1-rect'));

    dispatcher.executeLine('undo');
    const afterUndo = dispatcher.executeLine('tree') ?? '';
    assert.ok(!afterUndo.includes('*'));

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
