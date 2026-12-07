import type { SvgDocument } from '../model/SvgDocument.ts';

export class SvgSerializer {
  public serialize(doc: SvgDocument): string {
    const w = this.formatNum(doc.getWidth());
    const h = this.formatNum(doc.getHeight());
    const lines: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    ];

    for (const child of doc.getChildren()) {
      lines.push(...child.toSvgLines('  '));
    }

    lines.push('</svg>');
    return `${lines.join('\n')}\n`;
  }

  private formatNum(value: number): string {
    if (Number.isInteger(value)) {
      return String(value);
    }
    return String(Number(value.toFixed(4)));
  }
}
