import type { Shape } from '../model/Shape.ts';
import type { AttributeContext, AttributeHandler } from './AttributeHandler.ts';

export class AttributeHandlerRegistry {
  private readonly handlers: Map<string, AttributeHandler> = new Map();

  public register(handler: AttributeHandler): void {
    if (!handler || typeof handler.name !== 'string' || handler.name.trim() === '') {
      throw new Error('invalid AttributeHandler: missing name');
    }
    if (this.handlers.has(handler.name)) {
      throw new Error(`duplicate registration: attributes/${handler.name}`);
    }
    this.handlers.set(handler.name, handler);
  }

  public unregister(name: string): void {
    this.handlers.delete(name);
  }

  public has(name: string): boolean {
    return this.handlers.has(name);
  }

  public resolve(shape: Shape, attr: string, ctx: AttributeContext): AttributeHandler | null {
    const matched: AttributeHandler[] = [];
    for (const handler of this.handlers.values()) {
      if (handler.handles(shape, attr, ctx)) {
        matched.push(handler);
      }
    }
    if (matched.length === 0) {
      return null;
    }
    if (matched.length === 1) {
      return matched[0];
    }

    matched.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    const firstPriority = matched[0].priority ?? 0;
    const secondPriority = matched[1].priority ?? 0;
    if (firstPriority === secondPriority) {
      throw new Error(
        `conflicting attribute handlers for ${shape.getType()}.${attr}: ${matched[0].name}, ${matched[1].name}`,
      );
    }
    return matched[0];
  }
}
