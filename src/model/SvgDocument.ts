import type { TreeDecorator } from '../plugin/TreeDecorator.ts';
import { GroupShape } from './GroupShape.ts';
import type { Shape } from './Shape.ts';

export interface RemovedShapeInfo {
  shape: Shape;
  parent: GroupShape | null;
  index: number;
}

export class SvgDocument {
  private width: number;
  private height: number;
  private readonly children: Shape[] = [];
  private readonly idIndex: Map<string, Shape> = new Map();
  private filePath: string | null = null;
  private readonly autoIdCounters: Map<string, number> = new Map();

  public constructor(width = 800, height = 600) {
    this.width = width;
    this.height = height;
  }

  public getWidth(): number {
    return this.width;
  }

  public getHeight(): number {
    return this.height;
  }

  public setSize(width: number, height: number): void {
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      throw new Error('canvas width and height must be positive numbers');
    }
    this.width = width;
    this.height = height;
  }

  public getFilePath(): string | null {
    return this.filePath;
  }

  public setFilePath(filePath: string | null): void {
    this.filePath = filePath;
  }

  public getChildren(): readonly Shape[] {
    return this.children;
  }

  public hasId(id: string): boolean {
    return this.idIndex.has(id);
  }

  public findShape(id: string): Shape | undefined {
    return this.idIndex.get(id);
  }

  public getShape(id: string): Shape {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such shape: ${id}`);
    }
    return shape;
  }

  public getContainer(id: string): GroupShape {
    const shape = this.idIndex.get(id);
    if (!shape) {
      throw new Error(`no such container: ${id}`);
    }
    if (!(shape instanceof GroupShape)) {
      throw new Error(`not a container: ${id}`);
    }
    return shape;
  }

  public generateUniqueId(tagName: string): string {
    let seq = (this.autoIdCounters.get(tagName) ?? 0) + 1;
    while (this.idIndex.has(`${tagName}${seq}`)) {
      seq += 1;
    }
    this.autoIdCounters.set(tagName, seq);
    return `${tagName}${seq}`;
  }

  public addShape(shape: Shape, containerId?: string, index?: number): void {
    this.assertSubtreeIdsAvailable(shape);
    if (containerId !== undefined) {
      const container = this.getContainer(containerId);
      container.addChild(shape, index);
    } else {
      shape.setParent(null);
      if (index === undefined || index < 0 || index >= this.children.length) {
        this.children.push(shape);
      } else {
        this.children.splice(index, 0, shape);
      }
    }
    this.registerSubtree(shape);
  }

  public insertShapeIntoParent(shape: Shape, parent: GroupShape | null, index?: number): void {
    if (parent !== null) {
      this.addShape(shape, parent.getId(), index);
    } else {
      this.addShape(shape, undefined, index);
    }
  }

  public removeShape(id: string): RemovedShapeInfo {
    const shape = this.getShape(id);
    const parent = shape.getParent();
    if (parent instanceof GroupShape) {
      parent.assertChildRemovable(shape);
    }
    let index: number;
    if (parent instanceof GroupShape) {
      index = parent.removeChild(shape);
    } else {
      index = this.children.indexOf(shape);
      if (index === -1) {
        throw new Error(`no such shape: ${id}`);
      }
      this.children.splice(index, 1);
      shape.setParent(null);
    }
    this.unregisterSubtree(shape);
    return { shape, parent: parent instanceof GroupShape ? parent : null, index };
  }

  public getIndexInParent(shape: Shape): number {
    const parent = shape.getParent();
    if (parent instanceof GroupShape) {
      return parent.indexOfChild(shape);
    }
    return this.children.indexOf(shape);
  }

  public moveShapeToFront(id: string): number {
    const shape = this.getShape(id);
    const parent = shape.getParent();
    if (parent instanceof GroupShape) {
      return parent.moveChildToIndex(shape, parent.getChildren().length);
    }
    const oldIndex = this.children.indexOf(shape);
    this.children.splice(oldIndex, 1);
    this.children.push(shape);
    return oldIndex;
  }

  public moveShapeToBack(id: string): number {
    const shape = this.getShape(id);
    const parent = shape.getParent();
    if (parent instanceof GroupShape) {
      return parent.moveChildToIndex(shape, 0);
    }
    const oldIndex = this.children.indexOf(shape);
    this.children.splice(oldIndex, 1);
    this.children.unshift(shape);
    return oldIndex;
  }

  public moveShapeToIndex(id: string, targetIndex: number): number {
    const shape = this.getShape(id);
    const parent = shape.getParent();
    if (parent instanceof GroupShape) {
      return parent.moveChildToIndex(shape, targetIndex);
    }
    const oldIndex = this.children.indexOf(shape);
    this.children.splice(oldIndex, 1);
    const bounded = Math.max(0, Math.min(targetIndex, this.children.length));
    this.children.splice(bounded, 0, shape);
    return oldIndex;
  }

  public countElements(): number {
    let total = 0;
    for (const child of this.children) {
      total += child.countElements();
    }
    return total;
  }

  public formatTree(rootId?: string, decorators: readonly TreeDecorator[] = []): string {
    if (rootId !== undefined) {
      const root = this.getShape(rootId);
      const header = this.formatShapeTreeLine(root, decorators);
      const lines = [header];
      this.appendTreeChildren(root.getChildren(), '', lines, decorators);
      return lines.join('\n');
    }

    const rootBase = `svg (${this.formatNum(this.width)}x${this.formatNum(this.height)})`;
    const rootHeader = this.appendDecorators(rootBase, true, null, decorators);
    const lines = [rootHeader];
    this.appendTreeChildren(this.children, '', lines, decorators);
    return lines.join('\n');
  }

  private appendTreeChildren(
    children: readonly Shape[],
    prefix: string,
    lines: string[],
    decorators: readonly TreeDecorator[],
  ): void {
    for (let i = 0; i < children.length; i += 1) {
      const child = children[i];
      const isLast = i === children.length - 1;
      const branch = isLast ? '└── ' : '├── ';
      const childPrefix = prefix + (isLast ? '    ' : '│   ');
      lines.push(`${prefix}${branch}${this.formatShapeTreeLine(child, decorators)}`);
      if (child.isContainer()) {
        this.appendTreeChildren(child.getChildren(), childPrefix, lines, decorators);
      }
    }
  }

  private formatShapeTreeLine(shape: Shape, decorators: readonly TreeDecorator[]): string {
    const label = `${shape.getType()}#${shape.getId()}`;
    const summary = shape.formatTreeSummary();
    let base = label;
    if (summary) {
      const padded = label.length < 15 ? label.padEnd(15) : `${label}  `;
      base = `${padded}${summary}`;
    }
    return this.appendDecorators(base, false, shape, decorators);
  }

  private appendDecorators(
    base: string,
    isRoot: boolean,
    shape: Shape | null,
    decorators: readonly TreeDecorator[],
  ): string {
    if (decorators.length === 0) {
      return base;
    }
    const tags: string[] = [];
    for (const decorator of decorators) {
      const tag = decorator.decorate({ isRoot, shape, document: this });
      if (tag && tag.trim() !== '') {
        tags.push(tag.trim());
      }
    }
    return tags.length > 0 ? `${base} ${tags.join(' ')}` : base;
  }

  private assertSubtreeIdsAvailable(shape: Shape): void {
    if (this.idIndex.has(shape.getId())) {
      throw new Error(`id already exists: ${shape.getId()}`);
    }
    for (const child of shape.getChildren()) {
      this.assertSubtreeIdsAvailable(child);
    }
  }

  private registerSubtree(shape: Shape): void {
    this.idIndex.set(shape.getId(), shape);
    for (const child of shape.getChildren()) {
      this.registerSubtree(child);
    }
  }

  private unregisterSubtree(shape: Shape): void {
    this.idIndex.delete(shape.getId());
    for (const child of shape.getChildren()) {
      this.unregisterSubtree(child);
    }
  }

  private formatNum(value: number): string {
    if (Number.isInteger(value)) {
      return String(value);
    }
    return String(Number(value.toFixed(4)));
  }
}
