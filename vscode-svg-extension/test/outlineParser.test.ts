import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SvgOutlineParser } from '../src/SvgOutlineParser.ts';

describe('SvgOutlineParser', () => {
  const parser = new SvgOutlineParser();

  it('parses nested groups and unnamed elements', () => {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">
  <g id="flow">
    <rect id="start" x="30" y="70" width="120" height="60" fill="#4a90d9"/>
    <text x="60" y="105">Start</text>
  </g>
</svg>`;

    const roots = parser.parse(svg);
    assert.equal(roots.length, 1);
    assert.equal(roots[0].label, 'svg');
    assert.equal(roots[0].children.length, 1);

    const flow = roots[0].children[0];
    assert.equal(flow.label, 'g#flow');
    assert.equal(flow.children.length, 2);
    assert.equal(flow.children[0].label, 'rect#start');
    assert.equal(flow.children[1].label, 'text');
  });

  it('updates outline when document is edited', () => {
    const before = '<svg width="100" height="100"><rect id="r1" x="0" y="0" width="10" height="10"/></svg>';
    const after = '<svg width="100" height="100"><rect id="r1" x="0" y="0" width="10" height="10"/><circle id="c1" cx="50" cy="50" r="10"/></svg>';

    assert.equal(parser.parse(before)[0].children.length, 1);
    const updated = parser.parse(after);
    assert.equal(updated[0].children.length, 2);
    assert.equal(updated[0].children[1].label, 'circle#c1');
  });

  it('returns empty array safely on incomplete or malformed XML without crashing', () => {
    assert.deepEqual(parser.parse('<svg><g id="open"><rect id="r1"'), []);
    assert.deepEqual(parser.parse('<svg></g></svg>'), []);
    assert.deepEqual(parser.parse('<!-- unclosed comment'), []);
    assert.deepEqual(parser.parse(''), []);
  });
});
