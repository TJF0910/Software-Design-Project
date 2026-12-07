import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, it } from 'node:test';
import { BuiltinCommandsPlugin } from '../src/builtin/BuiltinCommandsPlugin.ts';
import { BuiltinShapesPlugin } from '../src/builtin/BuiltinShapesPlugin.ts';
import { CommandDispatcher } from '../src/command/CommandDispatcher.ts';
import { PluginHost } from '../src/host/PluginHost.ts';

function createDispatcher(): CommandDispatcher {
  const host = new PluginHost();
  host.activatePlugin(new BuiltinShapesPlugin());
  host.activatePlugin(new BuiltinCommandsPlugin());
  return new CommandDispatcher(host.getEditorContext());
}

describe('Commands, Undo/Redo & Transcripts', () => {
  it('executes Section 6 transcript and error cases', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svg-editor-test-'));
    const demoPath = path.join(tmpDir, 'demo.svg');
    const otherPath = path.join(tmpDir, 'other.svg');

    fs.writeFileSync(
      otherPath,
      `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect x="0" y="0" width="400" height="300" fill="#ffffff"/>
  <text id="t1" x="10" y="290">imported</text>
  <circle id="c1" cx="50" cy="50" r="10"/>
  <g id="g1">
    <rect id="r2" x="0" y="0" width="10" height="10"/>
    <circle id="c2" cx="5" cy="5" r="2"/>
  </g>
  <ellipse id="e1" cx="1" cy="2" rx="3" ry="4"/>
</svg>`,
      'utf-8',
    );

    const dispatcher = createDispatcher();

    assert.throws(() => dispatcher.executeLine('tree'), /no document\. use 'init' or 'read' first/);

    assert.equal(dispatcher.executeLine('init 800 600'), 'canvas 800x600 created');
    assert.equal(dispatcher.executeLine('create rect bg 0 0 800 600 #ffffff'), 'rect#bg created');
    assert.equal(dispatcher.executeLine('create text title 20 40 "My Diagram"'), 'text#title created');
    assert.equal(dispatcher.executeLine('create circle c1 100 100 20 red'), 'circle#c1 created');
    assert.equal(dispatcher.executeLine('create rect box 200 80 60 60 #3366ff'), 'rect#box created');

    assert.equal(dispatcher.executeLine('group markers c1 box'), 'g#markers created with 2 children');

    assert.equal(dispatcher.executeLine('move c1 30 0'), 'circle#c1 moved to (130,100)');
    assert.equal(dispatcher.executeLine('undo'), 'circle#c1 moved back to (100,100)');
    assert.equal(dispatcher.executeLine('redo'), 'circle#c1 moved to (130,100)');

    assert.equal(
      dispatcher.executeLine('set title text "My Diagram v2"'),
      'text#title updated: text="My Diagram v2"',
    );
    assert.equal(dispatcher.executeLine('undo'), 'text#title updated: text="My Diagram"');

    assert.throws(
      () => dispatcher.executeLine('group bad c1 markers'),
      /cannot group a container into its own descendant: markers/,
    );

    assert.equal(dispatcher.executeLine('delete box'), 'rect#box deleted');
    assert.equal(dispatcher.executeLine('undo'), 'rect#box restored into g#markers');

    assert.equal(dispatcher.executeLine(`save "${demoPath}"`), `saved to ${demoPath} (5 elements)`);
    assert.throws(() => dispatcher.executeLine('undo'), /undo not allowed after io command/);

    const readOut = dispatcher.executeLine(`read "${otherPath}"`);
    assert.equal(
      readOut,
      `warning: assigned id rect1 to unnamed <rect>\nread ${otherPath} (7 elements)`,
    );

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('executes Section 6.1 two-node flowchart transcript', () => {
    const dispatcher = createDispatcher();

    dispatcher.executeLine('init 800 600');
    dispatcher.executeLine('# comment line should be ignored');
    assert.equal(dispatcher.executeLine('# only comment'), null);

    assert.equal(dispatcher.executeLine('create g flowchart'), 'g#flowchart created');
    assert.equal(
      dispatcher.executeLine('create g node1 in flowchart'),
      'g#node1 created in g#flowchart',
    );
    assert.equal(
      dispatcher.executeLine('create rect start 120 100 160 60 #4a90d9 in node1'),
      'rect#start created in g#node1',
    );
    assert.equal(
      dispatcher.executeLine('create text start-label 155 135 "开始" in node1'),
      'text#start-label created in g#node1',
    );
    assert.equal(
      dispatcher.executeLine('create g node2 in flowchart'),
      'g#node2 created in g#flowchart',
    );
    assert.equal(
      dispatcher.executeLine('create rect process 520 100 160 60 #f5a623 in node2'),
      'rect#process created in g#node2',
    );
    assert.equal(
      dispatcher.executeLine('create text process-label 545 135 "处理数据" in node2'),
      'text#process-label created in g#node2',
    );
    assert.equal(
      dispatcher.executeLine('create line arrow1 280 130 520 130 black in flowchart'),
      'line#arrow1 created in g#flowchart',
    );

    assert.equal(dispatcher.executeLine('move node2 0 100'), 'g#node2 moved by (0,100)');
    assert.equal(dispatcher.executeLine('undo'), 'g#node2 moved back by (0,-100)');

    assert.equal(
      dispatcher.executeLine('set process-label text "处理数据 v2"'),
      'text#process-label updated: text="处理数据 v2"',
    );
  });

  it('handles ungroup, addto, front, back, and scale with undo/redo', () => {
    const dispatcher = createDispatcher();
    dispatcher.executeLine('init 400 400');
    dispatcher.executeLine('create g rootG');
    dispatcher.executeLine('create g subG in rootG');
    dispatcher.executeLine('create rect r1 10 10 20 20 in subG');
    dispatcher.executeLine('create circle c1 50 50 10');

    assert.throws(
      () => dispatcher.executeLine('ungroup rootG'),
      /cannot ungroup top-level container: rootG/,
    );
    assert.equal(dispatcher.executeLine('ungroup subG'), 'g#subG ungrouped (1 children promoted)');
    assert.equal(dispatcher.executeLine('undo'), 'g#subG restored');

    assert.equal(dispatcher.executeLine('addto rootG c1'), 'circle#c1 added to g#rootG');
    assert.equal(dispatcher.executeLine('front subG'), 'g#subG moved to front');
    assert.equal(dispatcher.executeLine('back subG'), 'g#subG moved to back');

    assert.throws(() => dispatcher.executeLine('scale r1 0'), /scale factor must be positive/);
    assert.equal(dispatcher.executeLine('scale r1 2'), 'rect#r1 scaled by 2');
    assert.equal(dispatcher.executeLine('undo'), 'rect#r1 scale reverted');
  });
});
