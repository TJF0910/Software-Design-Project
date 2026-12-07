import { CircleShape } from './CircleShape.ts';
import { EllipseShape } from './EllipseShape.ts';
import { GroupShape } from './GroupShape.ts';
import { LineShape } from './LineShape.ts';
import { RectShape } from './RectShape.ts';
import type { Shape } from './Shape.ts';
import { TextShape } from './TextShape.ts';

export class ShapeFactory {
  public createFromCli(type: string, id: string, params: string[]): Shape {
    switch (type) {
      case 'rect': {
        if (params.length < 4 || params.length > 5) {
          throw new Error('usage: create rect <id> <x> <y> <w> <h> [fill] [in <containerId>]');
        }
        return new RectShape(
          id,
          this.parseNum(params[0], 'x'),
          this.parseNum(params[1], 'y'),
          this.parseNonNeg(params[2], 'width'),
          this.parseNonNeg(params[3], 'height'),
          params[4],
        );
      }
      case 'circle': {
        if (params.length < 3 || params.length > 4) {
          throw new Error('usage: create circle <id> <cx> <cy> <r> [fill] [in <containerId>]');
        }
        return new CircleShape(
          id,
          this.parseNum(params[0], 'cx'),
          this.parseNum(params[1], 'cy'),
          this.parseNonNeg(params[2], 'r'),
          params[3],
        );
      }
      case 'ellipse': {
        if (params.length < 4 || params.length > 5) {
          throw new Error(
            'usage: create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <containerId>]',
          );
        }
        return new EllipseShape(
          id,
          this.parseNum(params[0], 'cx'),
          this.parseNum(params[1], 'cy'),
          this.parseNonNeg(params[2], 'rx'),
          this.parseNonNeg(params[3], 'ry'),
          params[4],
        );
      }
      case 'line': {
        if (params.length < 4 || params.length > 5) {
          throw new Error(
            'usage: create line <id> <x1> <y1> <x2> <y2> [stroke] [in <containerId>]',
          );
        }
        return new LineShape(
          id,
          this.parseNum(params[0], 'x1'),
          this.parseNum(params[1], 'y1'),
          this.parseNum(params[2], 'x2'),
          this.parseNum(params[3], 'y2'),
          params[4],
        );
      }
      case 'text': {
        if (params.length !== 3) {
          throw new Error('usage: create text <id> <x> <y> "content" [in <containerId>]');
        }
        return new TextShape(
          id,
          this.parseNum(params[0], 'x'),
          this.parseNum(params[1], 'y'),
          params[2],
        );
      }
      case 'g': {
        if (params.length !== 0) {
          throw new Error('usage: create g <id> [in <containerId>]');
        }
        return new GroupShape(id);
      }
      default:
        throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    }
  }

  public createFromXml(
    tagName: string,
    id: string,
    attrs: Record<string, string>,
    textContent: string,
  ): Shape {
    let shape: Shape;
    switch (tagName) {
      case 'rect':
        shape = new RectShape(
          id,
          this.parseOptionalNum(attrs['x'], 0, 'x'),
          this.parseOptionalNum(attrs['y'], 0, 'y'),
          this.parseOptionalNum(attrs['width'], 0, 'width'),
          this.parseOptionalNum(attrs['height'], 0, 'height'),
        );
        break;
      case 'circle':
        shape = new CircleShape(
          id,
          this.parseOptionalNum(attrs['cx'], 0, 'cx'),
          this.parseOptionalNum(attrs['cy'], 0, 'cy'),
          this.parseOptionalNum(attrs['r'], 0, 'r'),
        );
        break;
      case 'ellipse':
        shape = new EllipseShape(
          id,
          this.parseOptionalNum(attrs['cx'], 0, 'cx'),
          this.parseOptionalNum(attrs['cy'], 0, 'cy'),
          this.parseOptionalNum(attrs['rx'], 0, 'rx'),
          this.parseOptionalNum(attrs['ry'], 0, 'ry'),
        );
        break;
      case 'line':
        shape = new LineShape(
          id,
          this.parseOptionalNum(attrs['x1'], 0, 'x1'),
          this.parseOptionalNum(attrs['y1'], 0, 'y1'),
          this.parseOptionalNum(attrs['x2'], 0, 'x2'),
          this.parseOptionalNum(attrs['y2'], 0, 'y2'),
        );
        break;
      case 'text':
        shape = new TextShape(
          id,
          this.parseOptionalNum(attrs['x'], 0, 'x'),
          this.parseOptionalNum(attrs['y'], 0, 'y'),
          textContent,
        );
        break;
      case 'g':
        shape = new GroupShape(id);
        break;
      default:
        throw new Error(`unknown shape type: ${tagName} (is the plugin loaded?)`);
    }

    if (attrs['fill'] !== undefined) {
      shape.setFill(attrs['fill']);
    }
    if (attrs['stroke'] !== undefined) {
      shape.setStroke(attrs['stroke']);
    }
    if (attrs['stroke-width'] !== undefined) {
      shape.setStrokeWidth(this.parseNum(attrs['stroke-width'], 'stroke-width'));
    }
    return shape;
  }

  private parseNum(raw: string, name: string): number {
    const val = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(val)) {
      throw new Error(`invalid number for ${name}: ${raw}`);
    }
    return val;
  }

  private parseNonNeg(raw: string, name: string): number {
    const val = this.parseNum(raw, name);
    if (val < 0) {
      throw new Error(`${name} must be non-negative`);
    }
    return val;
  }

  private parseOptionalNum(raw: string | undefined, fallback: number, name: string): number {
    if (raw === undefined) {
      return fallback;
    }
    return this.parseNum(raw, name);
  }
}
