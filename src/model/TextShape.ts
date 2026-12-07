import { Shape } from './Shape.ts';

export class TextShape extends Shape {
  private x: number;
  private y: number;
  private text: string;

  public constructor(id: string, x: number, y: number, text: string) {
    super(id);
    this.x = x;
    this.y = y;
    this.text = text;
  }

  public getType(): string {
    return 'text';
  }

  public move(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }

  public scale(factor: number): void {
    this.x *= factor;
    this.y *= factor;
  }

  public getMoveFeedback(_dx: number, _dy: number): string {
    return `text#${this.getId()} moved to (${this.formatNum(this.x)},${this.formatNum(this.y)})`;
  }

  public getUndoMoveFeedback(_dx: number, _dy: number): string {
    return `text#${this.getId()} moved back to (${this.formatNum(this.x)},${this.formatNum(this.y)})`;
  }

  public formatTreeSummary(): string {
    const geom = `(${this.formatNum(this.x)},${this.formatNum(this.y)}) "${this.text}"`;
    const style = this.formatStyleInline();
    return style ? `${geom} ${style}` : geom;
  }

  public formatShow(): string {
    const lines = [
      `text#${this.getId()}  parent=${this.getParentLabel()}`,
      `  x=${this.formatNum(this.x)} y=${this.formatNum(this.y)} text="${this.text}"`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public toSvgLines(indent: string): string[] {
    const attrs = [
      `id="${this.escapeXml(this.getId())}"`,
      `x="${this.formatNum(this.x)}"`,
      `y="${this.formatNum(this.y)}"`,
      ...this.formatStyleSvgAttrs(),
    ];
    return [`${indent}<text ${attrs.join(' ')}>${this.escapeXml(this.text)}</text>`];
  }

  protected getAllowedSpecificAttributes(): readonly string[] {
    return ['x', 'y', 'text'];
  }

  protected getSpecificAttribute(attr: string): string | undefined {
    switch (attr) {
      case 'x':
        return String(this.x);
      case 'y':
        return String(this.y);
      case 'text':
        return this.text;
      default:
        return undefined;
    }
  }

  protected setSpecificAttribute(attr: string, value: string): boolean {
    switch (attr) {
      case 'x':
        this.x = this.parseNumber(value, 'x');
        return true;
      case 'y':
        this.y = this.parseNumber(value, 'y');
        return true;
      case 'text':
        this.text = value;
        return true;
      default:
        return false;
    }
  }
}
