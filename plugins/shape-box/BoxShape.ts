import { GroupShape } from '../../src/model/GroupShape.ts';
import type { Shape } from '../../src/model/Shape.ts';

export class BoxShape extends GroupShape {
  private readonly rectId: string;
  private readonly labelId: string;

  public constructor(id: string) {
    super(id);
    this.rectId = `${id}-rect`;
    this.labelId = `${id}-label`;
  }

  public getRectId(): string {
    return this.rectId;
  }

  public getLabelId(): string {
    return this.labelId;
  }

  public override isComposite(): boolean {
    return true;
  }

  public override assertChildRemovable(child: Shape): void {
    const childId = child.getId();
    if (childId === this.rectId || childId === this.labelId) {
      throw new Error(`cannot modify internal part of composite shape: ${childId}`);
    }
  }

  public override getMoveFeedback(dx: number, dy: number): string {
    return `box#${this.getId()} moved by (${this.formatNum(dx)},${this.formatNum(dy)})`;
  }

  public override getUndoMoveFeedback(dx: number, dy: number): string {
    return `box#${this.getId()} moved back by (${this.formatNum(-dx)},${this.formatNum(-dy)})`;
  }

  public override formatShow(): string {
    const lines = [
      `box#${this.getId()}  parent=${this.getParentLabel()}`,
      `  children=${this.getChildren().length}`,
      ...this.formatStyleShowLines(),
    ];
    return lines.join('\n');
  }

  public override toSvgLines(indent: string): string[] {
    const attrs = [
      `id="${this.escapeXml(this.getId())}"`,
      'data-kind="box"',
      ...this.formatStyleSvgAttrs(),
    ];
    const lines = [`${indent}<g ${attrs.join(' ')}>`];
    for (const child of this.getChildren()) {
      lines.push(...child.toSvgLines(`${indent}  `));
    }
    lines.push(`${indent}</g>`);
    return lines;
  }
}
