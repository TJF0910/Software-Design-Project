import { Shape } from './Shape.ts';

export class RectShape extends Shape {
  private x: number;
  private y: number;
  private width: number;
  private height: number;

  public constructor(
    id: string,
    x: number,
    y: number,
    width: number,
    height: number,
    fill?: string,
  ) {
    super(id);
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.fill = fill;
  }

  public getType(): string {
    return 'rect';
  }

  public move(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }

  public scale(factor: number): void {
    this.x *= factor;
    this.y *= factor;
    this.width *= factor;
    this.height *= factor;
  }

  public getMoveFeedback(_dx: number, _dy: number): string {
    return `rect#${this.getId()} moved to (${this.formatNum(this.x)},${this.formatNum(this.y)})`;
  }

  public getUndoMoveFeedback(_dx: number, _dy: number): string {
    return `rect#${this.getId()} moved back to (${this.formatNum(this.x)},${this.formatNum(this.y)})`;
  }

  public formatTreeSummary(): string {
    const geom = `x=${this.formatNum(this.x)} y=${this.formatNum(this.y)} w=${this.formatNum(this.width)} h=${this.formatNum(this.height)}`;
    const style = this.formatStyleInline();
    return style ? `${geom} ${style}` : geom;
  }

  public formatShow(): string {
    const lines = [
      `rect#${this.getId()}  parent=${this.getParentLabel()}`,
      `  x=${this.formatNum(this.x)} y=${this.formatNum(this.y)} width=${this.formatNum(this.width)} height=${this.formatNum(this.height)}`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public toSvgLines(indent: string): string[] {
    const attrs = [
      `id="${this.escapeXml(this.getId())}"`,
      `x="${this.formatNum(this.x)}"`,
      `y="${this.formatNum(this.y)}"`,
      `width="${this.formatNum(this.width)}"`,
      `height="${this.formatNum(this.height)}"`,
      ...this.formatStyleSvgAttrs(),
    ];
    return [`${indent}<rect ${attrs.join(' ')}/>`];
  }

  protected getAllowedSpecificAttributes(): readonly string[] {
    return ['x', 'y', 'width', 'height'];
  }

  protected getSpecificAttribute(attr: string): string | undefined {
    switch (attr) {
      case 'x':
        return String(this.x);
      case 'y':
        return String(this.y);
      case 'width':
        return String(this.width);
      case 'height':
        return String(this.height);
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
      case 'width':
        this.width = this.parseNonNegativeNumber(value, 'width');
        return true;
      case 'height':
        this.height = this.parseNonNegativeNumber(value, 'height');
        return true;
      default:
        return false;
    }
  }
}
