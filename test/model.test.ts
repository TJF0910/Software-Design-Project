import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BuiltinShapesPlugin } from '../src/builtin/BuiltinShapesPlugin.ts';
import { PluginHost } from '../src/host/PluginHost.ts';
import { CircleShape } from '../src/model/CircleShape.ts';
import { GroupShape } from '../src/model/GroupShape.ts';
import { RectShape } from '../src/model/RectShape.ts';
import { SvgDocument } from '../src/model/SvgDocument.ts';

describe('Domain Model & Composite', () => {
  it('moves and scales a GroupShape recursively', () => {
    const doc = new SvgDocument(800, 600);
    const group = new GroupShape('g1');
    const rect = new RectShape('r1', 10, 20, 100, 50, '#4a90d9');
    const circle = new CircleShape('c1', 50, 60, 10, 'red');

    doc.addShape(group);
    doc.addShape(rect, 'g1');
    doc.addShape(circle, 'g1');

    assert.equal(doc.countElements(), 3);

    group.move(15, -5);
    assert.equal(rect.getAttribute('x'), '25');
    assert.equal(rect.getAttribute('y'), '15');
    assert.equal(circle.getAttribute('cx'), '65');
    assert.equal(circle.getAttribute('cy'), '55');

    group.scale(2);
    assert.equal(rect.getAttribute('width'), '200');
    assert.equal(rect.getAttribute('height'), '100');
    assert.equal(circle.getAttribute('r'), '20');
  });

  it('rejects duplicate ids and unknown shape types', () => {
    const host = new PluginHost();
    host.activatePlugin(new BuiltinShapesPlugin());
    const registry = host.getEditorContext().getShapeRegistry();

    const doc = new SvgDocument();
    const r1 = registry.createFromCli('rect', 'r1', ['0', '0', '10', '10']);
    doc.addShape(r1);

    assert.throws(
      () => doc.addShape(registry.createFromCli('circle', 'r1', ['0', '0', '5'])),
      /id already exists: r1/,
    );

    assert.throws(
      () => registry.createFromCli('box', 'b1', ['0', '0', '10', '10', 'hi']),
      /unknown shape type: box \(is the plugin loaded\?\)/,
    );
  });

  it('validates setAttribute whitelist', () => {
    const rect = new RectShape('r1', 0, 0, 10, 20);
    rect.setAttribute('fill', '#fff');
    rect.setAttribute('stroke-width', '2');
    assert.equal(rect.getAttribute('fill'), '#fff');
    assert.equal(rect.getAttribute('stroke-width'), '2');
    assert.throws(() => rect.setAttribute('rx', '5'), /unknown attribute: rx/);
  });
});
