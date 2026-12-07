import { Shape } from './Shape.ts';

export class EllipseShape extends Shape {
  private cx: number;
  private cy: number;
  private rx: number;
  private ry: number;

  public constructor(
    id: string,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    fill?: string,
  ) {
    super(id);
    this.cx = cx;
    this.cy = cy;
    this.rx = rx;
    this.ry = ry;
    this.fill = fill;
  }

  public getType(): string {
    return 'ellipse';
  }

  public move(dx: number, dy: number): void {
    this.cx += dx;
    this.cy += dy;
  }

  public scale(factor: number): void {
    this.cx *= factor;
    this.cy *= factor;
    this.rx *= factor;
    this.ry *= factor;
  }

  public getMoveFeedback(_dx: number, _dy: number): string {
    return `ellipse#${this.getId()} moved to (${this.formatNum(this.cx)},${this.formatNum(this.cy)})`;
  }

  public getUndoMoveFeedback(_dx: number, _dy: number): string {
    return `ellipse#${this.getId()} moved back to (${this.formatNum(this.cx)},${this.formatNum(this.cy)})`;
  }

  public formatTreeSummary(): string {
    const geom = `cx=${this.formatNum(this.cx)} cy=${this.formatNum(this.cy)} rx=${this.formatNum(this.rx)} ry=${this.formatNum(this.ry)}`;
    const style = this.formatStyleInline();
    return style ? `${geom} ${style}` : geom;
  }

  public formatShow(): string {
    const lines = [
      `ellipse#${this.getId()}  parent=${this.getParentLabel()}`,
      `  cx=${this.formatNum(this.cx)} cy=${this.formatNum(this.cy)} rx=${this.formatNum(this.rx)} ry=${this.formatNum(this.ry)}`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public toSvgLines(indent: string): string[] {
    const attrs = [
      `id="${this.escapeXml(this.getId())}"`,
      `cx="${this.formatNum(this.cx)}"`,
      `cy="${this.formatNum(this.cy)}"`,
      `rx="${this.formatNum(this.rx)}"`,
      `ry="${this.formatNum(this.ry)}"`,
      ...this.formatStyleSvgAttrs(),
    ];
    return [`${indent}<ellipse ${attrs.join(' ')}/>`];
  }

  protected getAllowedSpecificAttributes(): readonly string[] {
    return ['cx', 'cy', 'rx', 'ry'];
  }

  protected getSpecificAttribute(attr: string): string | undefined {
    switch (attr) {
      case 'cx':
        return String(this.cx);
      case 'cy':
        return String(this.cy);
      case 'rx':
        return String(this.rx);
      case 'ry':
        return String(this.ry);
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
      case 'rx':
        this.rx = this.parseNonNegativeNumber(value, 'rx');
        return true;
      case 'ry':
        this.ry = this.parseNonNegativeNumber(value, 'ry');
        return true;
      default:
        return false;
    }
  }
}
