export abstract class Shape {
  private readonly id: string;
  private parent: Shape | null = null;
  protected fill?: string;
  protected stroke?: string;
  protected strokeWidth?: number;

  protected constructor(id: string) {
    if (!id || id.trim() === '') {
      throw new Error('shape id cannot be empty');
    }
    this.id = id;
  }

  public getId(): string {
    return this.id;
  }

  public getParent(): Shape | null {
    return this.parent;
  }

  public setParent(parent: Shape | null): void {
    this.parent = parent;
  }

  public getParentLabel(): string {
    return this.parent ? `g#${this.parent.getId()}` : 'svg';
  }

  public isContainer(): boolean {
    return false;
  }

  public isComposite(): boolean {
    return false;
  }

  public assertChildRemovable(_child: Shape): void {
    // Default containers allow removing any child.
  }

  public getChildren(): readonly Shape[] {
    return [];
  }

  public countElements(): number {
    return 1;
  }

  public getFill(): string | undefined {
    return this.fill;
  }

  public getStroke(): string | undefined {
    return this.stroke;
  }

  public getStrokeWidth(): number | undefined {
    return this.strokeWidth;
  }

  public setFill(fill: string | undefined): void {
    this.fill = fill;
  }

  public setStroke(stroke: string | undefined): void {
    this.stroke = stroke;
  }

  public setStrokeWidth(strokeWidth: number | undefined): void {
    this.strokeWidth = strokeWidth;
  }

  public getAttribute(attr: string): string | undefined {
    if (attr === 'fill') {
      return this.fill;
    }
    if (attr === 'stroke') {
      return this.stroke;
    }
    if (attr === 'stroke-width') {
      return this.strokeWidth !== undefined ? String(this.strokeWidth) : undefined;
    }
    return this.getSpecificAttribute(attr);
  }

  public setAttribute(attr: string, value: string): void {
    if (attr === 'fill') {
      this.fill = value === '' ? undefined : value;
      return;
    }
    if (attr === 'stroke') {
      this.stroke = value === '' ? undefined : value;
      return;
    }
    if (attr === 'stroke-width') {
      if (value === '') {
        this.strokeWidth = undefined;
      } else {
        this.strokeWidth = this.parsePositiveNumber(value, 'stroke-width');
      }
      return;
    }
    if (!this.setSpecificAttribute(attr, value)) {
      throw new Error(`unknown attribute: ${attr}`);
    }
  }

  public hasSpecificAttribute(attr: string): boolean {
    return this.getAllowedSpecificAttributes().includes(attr);
  }

  protected parseNumber(value: string, name: string): number {
    const num = Number(value);
    if (value.trim() === '' || !Number.isFinite(num)) {
      throw new Error(`invalid number for ${name}: ${value}`);
    }
    return num;
  }

  protected parseNonNegativeNumber(value: string, name: string): number {
    const num = this.parseNumber(value, name);
    if (num < 0) {
      throw new Error(`${name} must be non-negative`);
    }
    return num;
  }

  protected parsePositiveNumber(value: string, name: string): number {
    const num = this.parseNumber(value, name);
    if (num <= 0) {
      throw new Error(`${name} must be positive`);
    }
    return num;
  }

  protected formatNum(value: number): string {
    if (Number.isInteger(value)) {
      return String(value);
    }
    return String(Number(value.toFixed(4)));
  }

  protected formatStyleInline(): string {
    const parts: string[] = [];
    if (this.fill !== undefined) {
      parts.push(`fill=${this.fill}`);
    }
    if (this.stroke !== undefined) {
      parts.push(`stroke=${this.stroke}`);
    }
    if (this.strokeWidth !== undefined) {
      parts.push(`stroke-width=${this.formatNum(this.strokeWidth)}`);
    }
    return parts.join(' ');
  }

  protected formatStyleShowLines(): string[] {
    const parts: string[] = [];
    if (this.fill !== undefined) {
      parts.push(`fill=${this.fill}`);
    }
    if (this.stroke !== undefined) {
      parts.push(`stroke=${this.stroke}`);
    }
    if (this.strokeWidth !== undefined) {
      parts.push(`stroke-width=${this.formatNum(this.strokeWidth)}`);
    }
    return parts.length > 0 ? [`  ${parts.join(' ')}`] : [];
  }

  protected formatStyleSvgAttrs(): string[] {
    const attrs: string[] = [];
    if (this.fill !== undefined) {
      attrs.push(`fill="${this.escapeXml(this.fill)}"`);
    }
    if (this.stroke !== undefined) {
      attrs.push(`stroke="${this.escapeXml(this.stroke)}"`);
    }
    if (this.strokeWidth !== undefined) {
      attrs.push(`stroke-width="${this.formatNum(this.strokeWidth)}"`);
    }
    return attrs;
  }

  protected escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public abstract getType(): string;
  public abstract move(dx: number, dy: number): void;
  public abstract scale(factor: number): void;
  public abstract getMoveFeedback(dx: number, dy: number): string;
  public abstract getUndoMoveFeedback(dx: number, dy: number): string;
  public abstract formatTreeSummary(): string;
  public abstract formatShow(): string;
  public abstract toSvgLines(indent: string): string[];

  protected abstract getAllowedSpecificAttributes(): readonly string[];
  protected abstract getSpecificAttribute(attr: string): string | undefined;
  protected abstract setSpecificAttribute(attr: string, value: string): boolean;
}
