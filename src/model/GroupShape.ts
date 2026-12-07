import { Shape } from './Shape.ts';

export class GroupShape extends Shape {
  private readonly children: Shape[] = [];

  public constructor(id: string) {
    super(id);
  }

  public getType(): string {
    return 'g';
  }

  public override isContainer(): boolean {
    return true;
  }

  public override getChildren(): readonly Shape[] {
    return this.children;
  }

  public override countElements(): number {
    let total = 1;
    for (const child of this.children) {
      total += child.countElements();
    }
    return total;
  }

  public addChild(child: Shape, index?: number): void {
    child.setParent(this);
    if (index === undefined || index < 0 || index >= this.children.length) {
      this.children.push(child);
    } else {
      this.children.splice(index, 0, child);
    }
  }

  public removeChild(child: Shape): number {
    const idx = this.children.indexOf(child);
    if (idx === -1) {
      throw new Error(`shape ${child.getId()} is not a child of g#${this.getId()}`);
    }
    this.children.splice(idx, 1);
    child.setParent(null);
    return idx;
  }

  public indexOfChild(child: Shape): number {
    return this.children.indexOf(child);
  }

  public moveChildToIndex(child: Shape, targetIndex: number): number {
    const oldIndex = this.children.indexOf(child);
    if (oldIndex === -1) {
      throw new Error(`shape ${child.getId()} is not a child of g#${this.getId()}`);
    }
    this.children.splice(oldIndex, 1);
    const bounded = Math.max(0, Math.min(targetIndex, this.children.length));
    this.children.splice(bounded, 0, child);
    return oldIndex;
  }

  public containsDescendant(target: Shape): boolean {
    for (const child of this.children) {
      if (child === target) {
        return true;
      }
      if (child instanceof GroupShape && child.containsDescendant(target)) {
        return true;
      }
    }
    return false;
  }

  public move(dx: number, dy: number): void {
    for (const child of this.children) {
      child.move(dx, dy);
    }
  }

  public scale(factor: number): void {
    for (const child of this.children) {
      child.scale(factor);
    }
  }

  public getMoveFeedback(dx: number, dy: number): string {
    return `g#${this.getId()} moved by (${this.formatNum(dx)},${this.formatNum(dy)})`;
  }

  public getUndoMoveFeedback(dx: number, dy: number): string {
    return `g#${this.getId()} moved back by (${this.formatNum(-dx)},${this.formatNum(-dy)})`;
  }

  public formatTreeSummary(): string {
    return this.formatStyleInline();
  }

  public formatShow(): string {
    const lines = [
      `g#${this.getId()}  parent=${this.getParentLabel()}`,
      `  children=${this.children.length}`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public toSvgLines(indent: string): string[] {
    const attrs = [`id="${this.escapeXml(this.getId())}"`, ...this.formatStyleSvgAttrs()];
    if (this.children.length === 0) {
      return [`${indent}<g ${attrs.join(' ')}/>`];
    }
    const lines = [`${indent}<g ${attrs.join(' ')}>`];
    for (const child of this.children) {
      lines.push(...child.toSvgLines(`${indent}  `));
    }
    lines.push(`${indent}</g>`);
    return lines;
  }

  protected getAllowedSpecificAttributes(): readonly string[] {
    return [];
  }

  protected getSpecificAttribute(_attr: string): string | undefined {
    return undefined;
  }

  protected setSpecificAttribute(_attr: string, _value: string): boolean {
    return false;
  }
}
