import type { Shape } from '../model/Shape.ts';
import { SvgDocument } from '../model/SvgDocument.ts';
import type { ShapeRegistry } from '../plugin/ShapeRegistry.ts';

export interface SvgParseResult {
  document: SvgDocument;
  warnings: string[];
}

interface ParsedTag {
  name: string;
  attrs: Record<string, string>;
  selfClosing: boolean;
  isClosing: boolean;
}

interface PendingContainer {
  tagName: string;
  id: string;
  attrs: Record<string, string>;
  children: Shape[];
}

export class SvgParser {
  private readonly shapeRegistry: ShapeRegistry;

  public constructor(shapeRegistry: ShapeRegistry) {
    this.shapeRegistry = shapeRegistry;
  }

  public parse(xml: string): SvgParseResult {
    const cleaned = xml
      .replace(/<\?[\s\S]*?\?>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();

    const warnings: string[] = [];
    let pos = 0;
    let doc: SvgDocument | null = null;
    const containerStack: PendingContainer[] = [];

    while (pos < cleaned.length) {
      const lt = cleaned.indexOf('<', pos);
      if (lt === -1) {
        break;
      }
      const gt = this.findTagEnd(cleaned, lt + 1);
      if (gt === -1) {
        throw new Error('malformed XML: unclosed tag');
      }

      const rawTag = cleaned.slice(lt + 1, gt).trim();
      pos = gt + 1;

      if (!rawTag) {
        continue;
      }

      const tag = this.parseTag(rawTag);

      if (tag.isClosing) {
        if (tag.name === 'svg') {
          break;
        }
        if (tag.name === 'g') {
          const completed = containerStack.pop();
          if (!completed || !doc) {
            throw new Error('malformed XML: unexpected </g>');
          }
          const groupShape = this.shapeRegistry.createFromXml(
            completed.tagName,
            completed.id,
            completed.attrs,
            '',
            completed.children,
          );
          if (containerStack.length > 0) {
            containerStack[containerStack.length - 1].children.push(groupShape);
          } else {
            doc.addShape(groupShape);
          }
        }
        continue;
      }

      if (tag.name === 'svg') {
        const { width, height } = this.extractCanvasSize(tag.attrs);
        doc = new SvgDocument(width, height);
        if (tag.selfClosing) {
          break;
        }
        continue;
      }

      if (!doc) {
        throw new Error('malformed SVG: missing <svg> root element');
      }

      let id = tag.attrs['id'];
      if (!id) {
        id = doc.generateUniqueId(tag.name);
        warnings.push(`warning: assigned id ${id} to unnamed <${tag.name}>`);
      }

      if (tag.name === 'g') {
        if (tag.selfClosing) {
          const emptyGroup = this.shapeRegistry.createFromXml('g', id, tag.attrs, '', []);
          if (containerStack.length > 0) {
            containerStack[containerStack.length - 1].children.push(emptyGroup);
          } else {
            doc.addShape(emptyGroup);
          }
        } else {
          containerStack.push({
            tagName: tag.name,
            id,
            attrs: tag.attrs,
            children: [],
          });
        }
        continue;
      }

      let textContent = '';
      if (tag.name === 'text' && !tag.selfClosing) {
        const closeIdx = cleaned.indexOf('</text>', pos);
        if (closeIdx === -1) {
          throw new Error('malformed XML: unclosed <text> element');
        }
        textContent = this.unescapeXml(cleaned.slice(pos, closeIdx));
        pos = closeIdx + '</text>'.length;
      }

      const shape = this.shapeRegistry.createFromXml(tag.name, id, tag.attrs, textContent);
      if (containerStack.length > 0) {
        containerStack[containerStack.length - 1].children.push(shape);
      } else {
        doc.addShape(shape);
      }
    }

    if (!doc) {
      throw new Error('malformed SVG: missing <svg> root element');
    }

    if (containerStack.length > 0) {
      throw new Error('malformed XML: unclosed <g> element');
    }

    return { document: doc, warnings };
  }

  private findTagEnd(xml: string, start: number): number {
    let quote: string | null = null;
    for (let i = start; i < xml.length; i += 1) {
      const ch = xml[i];
      if (quote) {
        if (ch === quote) {
          quote = null;
        }
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        return i;
      }
    }
    return -1;
  }

  private parseTag(rawTag: string): ParsedTag {
    if (rawTag.startsWith('/')) {
      return {
        name: rawTag.slice(1).trim(),
        attrs: {},
        selfClosing: false,
        isClosing: true,
      };
    }

    let selfClosing = false;
    let body = rawTag;
    if (body.endsWith('/')) {
      selfClosing = true;
      body = body.slice(0, -1).trim();
    }

    const nameMatch = /^([^\s/>]+)/.exec(body);
    if (!nameMatch) {
      throw new Error(`malformed XML tag: <${rawTag}>`);
    }
    const name = nameMatch[1];
    const attrString = body.slice(name.length);
    const attrs: Record<string, string> = {};

    const attrRegex = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let match: RegExpExecArray | null;
    while ((match = attrRegex.exec(attrString)) !== null) {
      const key = match[1];
      const val = match[2] !== undefined ? match[2] : match[3];
      attrs[key] = this.unescapeXml(val);
    }

    return { name, attrs, selfClosing, isClosing: false };
  }

  private extractCanvasSize(attrs: Record<string, string>): { width: number; height: number } {
    let width = this.parseDimension(attrs['width']);
    let height = this.parseDimension(attrs['height']);

    if ((width === undefined || height === undefined) && attrs['viewBox']) {
      const parts = attrs['viewBox'].trim().split(/[\s,]+/);
      if (parts.length === 4) {
        const vbW = Number(parts[2]);
        const vbH = Number(parts[3]);
        if (width === undefined && Number.isFinite(vbW) && vbW > 0) {
          width = vbW;
        }
        if (height === undefined && Number.isFinite(vbH) && vbH > 0) {
          height = vbH;
        }
      }
    }

    return {
      width: width ?? 800,
      height: height ?? 600,
    };
  }

  private parseDimension(raw: string | undefined): number | undefined {
    if (!raw) {
      return undefined;
    }
    const cleaned = raw.trim().replace(/px$/i, '');
    const num = Number(cleaned);
    return Number.isFinite(num) && num > 0 ? num : undefined;
  }

  private unescapeXml(text: string): string {
    return text
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&');
  }
}
