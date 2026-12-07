import { Shape } from './Shape.ts';

export class LineShape extends Shape {
  private x1: number;
  private y1: number;
  private x2: number;
  private y2: number;

  public constructor(
    id: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke?: string,
  ) {
    super(id);
    this.x1 = x1;
    this.y1 = y1;
    this.x2 = x2;
    this.y2 = y2;
    this.stroke = stroke;
  }

  public getType(): string {
    return 'line';
  }

  public move(dx: number, dy: number): void {
    this.x1 += dx;
    this.y1 += dy;
    this.x2 += dx;
    this.y2 += dy;
  }

  public scale(factor: number): void {
    this.x1 *= factor;
    this.y1 *= factor;
    this.x2 *= factor;
    this.y2 *= factor;
  }

  public getMoveFeedback(dx: number, dy: number): string {
    return `line#${this.getId()} moved by (${this.formatNum(dx)},${this.formatNum(dy)})`;
  }

  public getUndoMoveFeedback(dx: number, dy: number): string {
    return `line#${this.getId()} moved back by (${this.formatNum(-dx)},${this.formatNum(-dy)})`;
  }

  public formatTreeSummary(): string {
    const geom = `(${this.formatNum(this.x1)},${this.formatNum(this.y1)}) -> (${this.formatNum(this.x2)},${this.formatNum(this.y2)})`;
    const style = this.formatStyleInline();
    return style ? `${geom} ${style}` : geom;
  }

  public formatShow(): string {
    const lines = [
      `line#${this.getId()}  parent=${this.getParentLabel()}`,
      `  x1=${this.formatNum(this.x1)} y1=${this.formatNum(this.y1)} x2=${this.formatNum(this.x2)} y2=${this.formatNum(this.y2)}`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public toSvgLines(indent: string): string[] {
    const attrs = [
      `id="${this.escapeXml(this.getId())}"`,
      `x1="${this.formatNum(this.x1)}"`,
      `y1="${this.formatNum(this.y1)}"`,
      `x2="${this.formatNum(this.x2)}"`,
      `y2="${this.formatNum(this.y2)}"`,
      ...this.formatStyleSvgAttrs(),
    ];
    return [`${indent}<line ${attrs.join(' ')}/>`];
  }

  protected getAllowedSpecificAttributes(): readonly string[] {
    return ['x1', 'y1', 'x2', 'y2'];
  }

  protected getSpecificAttribute(attr: string): string | undefined {
    switch (attr) {
      case 'x1':
        return String(this.x1);
      case 'y1':
        return String(this.y1);
      case 'x2':
        return String(this.x2);
      case 'y2':
        return String(this.y2);
      default:
        return undefined;
    }
  }

  protected setSpecificAttribute(attr: string, value: string): boolean {
    switch (attr) {
      case 'x1':
        this.x1 = this.parseNumber(value, 'x1');
        return true;
      case 'y1':
        this.y1 = this.parseNumber(value, 'y1');
        return true;
      case 'x2':
        this.x2 = this.parseNumber(value, 'x2');
        return true;
      case 'y2':
        this.y2 = this.parseNumber(value, 'y2');
        return true;
      default:
        return false;
    }
  }
}
