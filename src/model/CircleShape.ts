import { Shape } from './Shape.ts';

export class CircleShape extends Shape {
  private cx: number;
  private cy: number;
  private r: number;

  public constructor(id: string, cx: number, cy: number, r: number, fill?: string) {
    super(id);
    this.cx = cx;
    this.cy = cy;
    this.r = r;
    this.fill = fill;
  }

  public getType(): string {
    return 'circle';
  }

  public move(dx: number, dy: number): void {
    this.cx += dx;
    this.cy += dy;
  }

  public scale(factor: number): void {
    this.cx *= factor;
    this.cy *= factor;
    this.r *= factor;
  }

  public getMoveFeedback(_dx: number, _dy: number): string {
    return `circle#${this.getId()} moved to (${this.formatNum(this.cx)},${this.formatNum(this.cy)})`;
  }

  public getUndoMoveFeedback(_dx: number, _dy: number): string {
    return `circle#${this.getId()} moved back to (${this.formatNum(this.cx)},${this.formatNum(this.cy)})`;
  }

  public formatTreeSummary(): string {
    const geom = `cx=${this.formatNum(this.cx)} cy=${this.formatNum(this.cy)} r=${this.formatNum(this.r)}`;
    const style = this.formatStyleInline();
    return style ? `${geom} ${style}` : geom;
  }

  public formatShow(): string {
    const lines = [
      `circle#${this.getId()}  parent=${this.getParentLabel()}`,
      `  cx=${this.formatNum(this.cx)} cy=${this.formatNum(this.cy)} r=${this.formatNum(this.r)}`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public toSvgLines(indent: string): string[] {
    const attrs = [
      `id="${this.escapeXml(this.getId())}"`,
      `cx="${this.formatNum(this.cx)}"`,
      `cy="${this.formatNum(this.cy)}"`,
      `r="${this.formatNum(this.r)}"`,
      ...this.formatStyleSvgAttrs(),
    ];
    return [`${indent}<circle ${attrs.join(' ')}/>`];
  }

  protected getAllowedSpecificAttributes(): readonly string[] {
    return ['cx', 'cy', 'r'];
  }

  protected getSpecificAttribute(attr: string): string | undefined {
    switch (attr) {
      case 'cx':
        return String(this.cx);
      case 'cy':
        return String(this.cy);
      case 'r':
        return String(this.r);
      default:
        return undefined;
    }
  }

  protected setSpecificAttribute(attr: string, value: string): boolean {
    switch (attr) {
      case 'cx':
        this.cx = this.parseNumber(value, 'cx');
        return true;
      case 'cy':
        this.cy = this.parseNumber(value, 'cy');
        return true;
      case 'r':
        this.r = this.parseNonNegativeNumber(value, 'r');
        return true;
      default:
        return false;
    }
  }
}
