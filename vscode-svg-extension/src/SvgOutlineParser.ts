export interface SvgOutlineNode {
  label: string;
  tagName: string;
  id?: string;
  startOffset: number;
  endOffset: number;
  nameStartOffset: number;
  nameEndOffset: number;
  children: SvgOutlineNode[];
}

export class SvgOutlineParser {
  public parse(text: string): SvgOutlineNode[] {
    try {
      const roots: SvgOutlineNode[] = [];
      const stack: SvgOutlineNode[] = [];
      let pos = 0;

      while (pos < text.length) {
        const lt = text.indexOf('<', pos);
        if (lt === -1) {
          break;
        }

        if (text.startsWith('<?', lt)) {
          const endDecl = text.indexOf('?>', lt + 2);
          if (endDecl === -1) {
            return [];
          }
          pos = endDecl + 2;
          continue;
        }

        if (text.startsWith('<!--', lt)) {
          const endComment = text.indexOf('-->', lt + 4);
          if (endComment === -1) {
            return [];
          }
          pos = endComment + 3;
          continue;
        }

        const gt = this.findTagEnd(text, lt + 1);
        if (gt === -1) {
          return [];
        }

        const rawTag = text.slice(lt + 1, gt).trim();
        if (!rawTag) {
          return [];
        }

        if (rawTag.startsWith('/')) {
          const closeName = rawTag.slice(1).trim();
          const top = stack.pop();
          if (!top || top.tagName !== closeName) {
            return [];
          }
          top.endOffset = gt + 1;
          pos = gt + 1;
          continue;
        }

        const selfClosing = rawTag.endsWith('/');
        const body = selfClosing ? rawTag.slice(0, -1).trim() : rawTag;
        const nameMatch = /^([A-Za-z_][\w:.-]*)/.exec(body);
        if (!nameMatch) {
          return [];
        }

        const tagName = nameMatch[1];
        const idMatch = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(body.slice(tagName.length));
        const id = idMatch ? (idMatch[1] ?? idMatch[2]) : undefined;
        const label = id ? `${tagName}#${id}` : tagName;

        const nameStartOffset = lt + 1;
        const nameEndOffset = Math.min(gt, nameStartOffset + tagName.length);

        const node: SvgOutlineNode = {
          label,
          tagName,
          id,
          startOffset: lt,
          endOffset: gt + 1,
          nameStartOffset,
          nameEndOffset,
          children: [],
        };

        if (stack.length > 0) {
          stack[stack.length - 1].children.push(node);
        } else {
          roots.push(node);
        }

        if (!selfClosing) {
          stack.push(node);
        }

        pos = gt + 1;
      }

      if (stack.length > 0) {
        return [];
      }

      return roots;
    } catch {
      return [];
    }
  }

  private findTagEnd(text: string, start: number): number {
    let quote: string | null = null;
    for (let i = start; i < text.length; i += 1) {
      const ch = text[i];
      if (quote) {
        if (ch === quote) {
          quote = null;
        }
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '<') {
        return -1;
      } else if (ch === '>') {
        return i;
      }
    }
    return -1;
  }
}
