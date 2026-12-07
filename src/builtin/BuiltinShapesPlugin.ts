import { CircleShape } from '../model/CircleShape.ts';
import { EllipseShape } from '../model/EllipseShape.ts';
import { GroupShape } from '../model/GroupShape.ts';
import { LineShape } from '../model/LineShape.ts';
import { RectShape } from '../model/RectShape.ts';
import type { Shape } from '../model/Shape.ts';
import { TextShape } from '../model/TextShape.ts';
import type { Plugin, PluginContext } from '../plugin/Plugin.ts';
import type { ShapeProvider } from '../plugin/ShapeProvider.ts';

function parseNum(raw: string, name: string): number {
  const val = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(val)) {
    throw new Error(`invalid number for ${name}: ${raw}`);
  }
  return val;
}

function parseNonNeg(raw: string, name: string): number {
  const val = parseNum(raw, name);
  if (val < 0) {
    throw new Error(`${name} must be non-negative`);
  }
  return val;
}

function parseOptNum(raw: string | undefined, fallback: number, name: string): number {
  return raw === undefined ? fallback : parseNum(raw, name);
}

function applyXmlStyles(shape: Shape, attrs: Record<string, string>): Shape {
  if (attrs['fill'] !== undefined) {
    shape.setFill(attrs['fill']);
  }
  if (attrs['stroke'] !== undefined) {
    shape.setStroke(attrs['stroke']);
  }
  if (attrs['stroke-width'] !== undefined) {
    shape.setStrokeWidth(parseNum(attrs['stroke-width'], 'stroke-width'));
  }
  return shape;
}

export class BuiltinShapesPlugin implements Plugin {
  public readonly name = 'builtin-shapes';

  public activate(context: PluginContext): void {
    const providers: ShapeProvider[] = [
      {
        type: 'rect',
        createFromCli: (id, params) => {
          if (params.length < 4 || params.length > 5) {
            throw new Error('usage: create rect <id> <x> <y> <w> <h> [fill] [in <containerId>]');
          }
          return new RectShape(
            id,
            parseNum(params[0], 'x'),
            parseNum(params[1], 'y'),
            parseNonNeg(params[2], 'width'),
            parseNonNeg(params[3], 'height'),
            params[4],
          );
        },
        createFromXml: (id, attrs) =>
          applyXmlStyles(
            new RectShape(
              id,
              parseOptNum(attrs['x'], 0, 'x'),
              parseOptNum(attrs['y'], 0, 'y'),
              parseOptNum(attrs['width'], 0, 'width'),
              parseOptNum(attrs['height'], 0, 'height'),
            ),
            attrs,
          ),
      },
      {
        type: 'circle',
        createFromCli: (id, params) => {
          if (params.length < 3 || params.length > 4) {
            throw new Error('usage: create circle <id> <cx> <cy> <r> [fill] [in <containerId>]');
          }
          return new CircleShape(
            id,
            parseNum(params[0], 'cx'),
            parseNum(params[1], 'cy'),
            parseNonNeg(params[2], 'r'),
            params[3],
          );
        },
        createFromXml: (id, attrs) =>
          applyXmlStyles(
            new CircleShape(
              id,
              parseOptNum(attrs['cx'], 0, 'cx'),
              parseOptNum(attrs['cy'], 0, 'cy'),
              parseOptNum(attrs['r'], 0, 'r'),
            ),
            attrs,
          ),
      },
      {
        type: 'ellipse',
        createFromCli: (id, params) => {
          if (params.length < 4 || params.length > 5) {
            throw new Error(
              'usage: create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <containerId>]',
            );
          }
          return new EllipseShape(
            id,
            parseNum(params[0], 'cx'),
            parseNum(params[1], 'cy'),
            parseNonNeg(params[2], 'rx'),
            parseNonNeg(params[3], 'ry'),
            params[4],
          );
        },
        createFromXml: (id, attrs) =>
          applyXmlStyles(
            new EllipseShape(
              id,
              parseOptNum(attrs['cx'], 0, 'cx'),
              parseOptNum(attrs['cy'], 0, 'cy'),
              parseOptNum(attrs['rx'], 0, 'rx'),
              parseOptNum(attrs['ry'], 0, 'ry'),
            ),
            attrs,
          ),
      },
      {
        type: 'line',
        createFromCli: (id, params) => {
          if (params.length < 4 || params.length > 5) {
            throw new Error(
              'usage: create line <id> <x1> <y1> <x2> <y2> [stroke] [in <containerId>]',
            );
          }
          return new LineShape(
            id,
            parseNum(params[0], 'x1'),
            parseNum(params[1], 'y1'),
            parseNum(params[2], 'x2'),
            parseNum(params[3], 'y2'),
            params[4],
          );
        },
        createFromXml: (id, attrs) =>
          applyXmlStyles(
            new LineShape(
              id,
              parseOptNum(attrs['x1'], 0, 'x1'),
              parseOptNum(attrs['y1'], 0, 'y1'),
              parseOptNum(attrs['x2'], 0, 'x2'),
              parseOptNum(attrs['y2'], 0, 'y2'),
            ),
            attrs,
          ),
      },
      {
        type: 'text',
        createFromCli: (id, params) => {
          if (params.length !== 3) {
            throw new Error('usage: create text <id> <x> <y> "content" [in <containerId>]');
          }
          return new TextShape(
            id,
            parseNum(params[0], 'x'),
            parseNum(params[1], 'y'),
            params[2],
          );
        },
        createFromXml: (id, attrs, textContent) =>
          applyXmlStyles(
            new TextShape(
              id,
              parseOptNum(attrs['x'], 0, 'x'),
              parseOptNum(attrs['y'], 0, 'y'),
              textContent,
            ),
            attrs,
          ),
      },
      {
        type: 'g',
        createFromCli: (id, params) => {
          if (params.length !== 0) {
            throw new Error('usage: create g <id> [in <containerId>]');
          }
          return new GroupShape(id);
        },
        createFromXml: (id, attrs, _textContent, children = []) => {
          const group = new GroupShape(id);
          applyXmlStyles(group, attrs);
          for (const child of children) {
            group.addChild(child);
          }
          return group;
        },
      },
    ];

    for (const provider of providers) {
      context.registerShape(provider);
    }
  }
}
