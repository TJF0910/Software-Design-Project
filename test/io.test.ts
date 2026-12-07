import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BuiltinShapesPlugin } from '../src/builtin/BuiltinShapesPlugin.ts';
import { PluginHost } from '../src/host/PluginHost.ts';
import { SvgParser } from '../src/io/SvgParser.ts';
import { SvgSerializer } from '../src/io/SvgSerializer.ts';
import { GroupShape } from '../src/model/GroupShape.ts';
import { RectShape } from '../src/model/RectShape.ts';
import { SvgDocument } from '../src/model/SvgDocument.ts';
import { TextShape } from '../src/model/TextShape.ts';

function createParser(): SvgParser {
  const host = new PluginHost();
  host.activatePlugin(new BuiltinShapesPlugin());
  return new SvgParser(host.getEditorContext().getShapeRegistry());
}

describe('SVG Parser & Serializer', () => {
  it('parses external SVG with missing id and emits warning', () => {
    const otherSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect x="0" y="0" width="400" height="300" fill="#ffffff"/>
  <text id="t1" x="10" y="290">imported</text>
  <circle id="c1" cx="50" cy="50" r="10"/>
  <g id="g1">
    <rect id="r2" x="0" y="0" width="10" height="10"/>
    <circle id="c2" cx="5" cy="5" r="2"/>
  </g>
  <ellipse id="e1" cx="1" cy="2" rx="3" ry="4"/>
</svg>`;

    const parser = createParser();
    const { document, warnings } = parser.parse(otherSvg);

    assert.deepEqual(warnings, ['warning: assigned id rect1 to unnamed <rect>']);
    assert.equal(document.getWidth(), 400);
    assert.equal(document.getHeight(), 300);
    assert.equal(document.countElements(), 7);
    assert.equal(document.getShape('rect1').getType(), 'rect');
    assert.equal(document.getShape('r2').getParent()?.getId(), 'g1');
  });

  it('round-trips document through SvgSerializer and SvgParser', () => {
    const doc = new SvgDocument(400, 200);
    const g = new GroupShape('flow');
    doc.addShape(g);
    doc.addShape(new RectShape('start', 30, 70, 120, 60, '#4a90d9'), 'flow');
    doc.addShape(new TextShape('label', 60, 105, 'A & B <1>'), 'flow');

    const xml = new SvgSerializer().serialize(doc);
    const { document: parsed, warnings } = createParser().parse(xml);

    assert.deepEqual(warnings, []);
    assert.equal(parsed.countElements(), 3);
    assert.equal(parsed.getShape('label').getAttribute('text'), 'A & B <1>');
  });
});
