import type { Shape } from '../model/Shape.ts';
import type { ShapeProvider } from './ShapeProvider.ts';

export class ShapeRegistry {
  private readonly providers: Map<string, ShapeProvider> = new Map();

  public register(provider: ShapeProvider): void {
    if (!provider || typeof provider.type !== 'string' || provider.type.trim() === '') {
      throw new Error('invalid ShapeProvider: missing type');
    }
    if (this.providers.has(provider.type)) {
      throw new Error(`duplicate registration: shapes/${provider.type}`);
    }
    this.providers.set(provider.type, provider);
  }

  public unregister(type: string): void {
    this.providers.delete(type);
  }

  public has(type: string): boolean {
    return this.providers.has(type);
  }

  public get(type: string): ShapeProvider | undefined {
    return this.providers.get(type);
  }

  public createFromCli(type: string, id: string, params: string[]): Shape {
    const provider = this.providers.get(type);
    if (!provider) {
      throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    }
    return provider.createFromCli(id, params);
  }

  public createFromXml(
    tagName: string,
    id: string,
    attrs: Record<string, string>,
    textContent: string,
    children?: Shape[],
  ): Shape {
    const dataKind = attrs['data-kind'];
    if (tagName === 'g' && dataKind) {
      const kindProvider = this.providers.get(dataKind);
      if (kindProvider) {
        return kindProvider.createFromXml(id, attrs, textContent, children);
      }
    }

    const provider = this.providers.get(tagName);
    if (!provider) {
      throw new Error(`unknown shape type: ${tagName} (is the plugin loaded?)`);
    }
    return provider.createFromXml(id, attrs, textContent, children);
  }
}
