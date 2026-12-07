import type { TreeDecorator } from './TreeDecorator.ts';

export class TreeDecoratorRegistry {
  private readonly decorators: Map<string, TreeDecorator> = new Map();

  public register(decorator: TreeDecorator): void {
    if (!decorator || typeof decorator.name !== 'string' || decorator.name.trim() === '') {
      throw new Error('invalid TreeDecorator: missing name');
    }
    if (this.decorators.has(decorator.name)) {
      throw new Error(`duplicate registration: decorators/${decorator.name}`);
    }
    this.decorators.set(decorator.name, decorator);
  }

  public unregister(name: string): void {
    this.decorators.delete(name);
  }

  public has(name: string): boolean {
    return this.decorators.has(name);
  }

  public list(): readonly TreeDecorator[] {
    return [...this.decorators.values()];
  }
}
