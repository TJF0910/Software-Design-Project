import { EditorContext } from '../command/EditorContext.ts';
import type { AttributeHandler } from '../plugin/AttributeHandler.ts';
import type { CommandDefinition } from '../plugin/CommandDefinition.ts';
import type { EditorEventListener } from '../plugin/EditorEvent.ts';
import type { Plugin, PluginContext } from '../plugin/Plugin.ts';
import type { ShapeProvider } from '../plugin/ShapeProvider.ts';
import type { TreeDecorator } from '../plugin/TreeDecorator.ts';

export interface PluginContributes {
  shapes?: string[];
  commands?: string[];
  decorators?: string[];
  attributes?: string[];
}

export interface PluginManifest {
  name: string;
  contributes: PluginContributes;
}

class StagedPluginContext implements PluginContext {
  public readonly shapes: ShapeProvider[] = [];
  public readonly commands: CommandDefinition[] = [];
  public readonly decorators: TreeDecorator[] = [];
  public readonly attributes: AttributeHandler[] = [];
  public readonly listeners: EditorEventListener[] = [];
  private readonly options: Record<string, unknown>;

  public constructor(options: Record<string, unknown>) {
    this.options = options;
  }

  public registerShape(provider: ShapeProvider): void {
    this.shapes.push(provider);
  }

  public registerCommand(definition: CommandDefinition): void {
    this.commands.push(definition);
  }

  public registerTreeDecorator(decorator: TreeDecorator): void {
    this.decorators.push(decorator);
  }

  public registerAttributeHandler(handler: AttributeHandler): void {
    this.attributes.push(handler);
  }

  public onEditorEvent(listener: EditorEventListener): void {
    this.listeners.push(listener);
  }

  public getOptions<T = Record<string, unknown>>(): T {
    return this.options as T;
  }
}

export class PluginHost {
  private readonly editorContext: EditorContext;

  public constructor(editorContext: EditorContext = new EditorContext()) {
    this.editorContext = editorContext;
  }

  public getEditorContext(): EditorContext {
    return this.editorContext;
  }

  public activatePlugin(
    plugin: Plugin,
    options: Record<string, unknown> = {},
    manifest?: PluginManifest,
  ): void {
    const pluginName = manifest?.name ?? plugin.name ?? 'anonymous-plugin';
    const staged = new StagedPluginContext(options);

    try {
      plugin.activate(staged);
    } catch (err: unknown) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new Error(`plugin failed to activate: ${pluginName} (${reason})`);
    }

    if (manifest) {
      this.validateManifest(pluginName, manifest.contributes, staged);
    }

    const committedShapes: string[] = [];
    const committedCommands: string[] = [];
    const committedDecorators: string[] = [];
    const committedAttributes: string[] = [];
    const committedListeners: EditorEventListener[] = [];

    try {
      for (const s of staged.shapes) {
        this.editorContext.getShapeRegistry().register(s);
        committedShapes.push(s.type);
      }
      for (const c of staged.commands) {
        this.editorContext.getCommandRegistry().register(c);
        committedCommands.push(c.name);
      }
      for (const d of staged.decorators) {
        this.editorContext.getTreeDecoratorRegistry().register(d);
        committedDecorators.push(d.name);
      }
      for (const a of staged.attributes) {
        this.editorContext.getAttributeHandlerRegistry().register(a);
        committedAttributes.push(a.name);
      }
      for (const l of staged.listeners) {
        this.editorContext.addEventListener(l);
        committedListeners.push(l);
      }
    } catch (err: unknown) {
      for (const s of committedShapes) {
        this.editorContext.getShapeRegistry().unregister(s);
      }
      for (const c of committedCommands) {
        this.editorContext.getCommandRegistry().unregister(c);
      }
      for (const d of committedDecorators) {
        this.editorContext.getTreeDecoratorRegistry().unregister(d);
      }
      for (const a of committedAttributes) {
        this.editorContext.getAttributeHandlerRegistry().unregister(a);
      }
      for (const l of committedListeners) {
        this.editorContext.removeEventListener(l);
      }
      throw err;
    }
  }

  private validateManifest(
    pluginName: string,
    contributes: PluginContributes,
    staged: StagedPluginContext,
  ): void {
    const pairs: Array<[string, string[], string[]]> = [
      ['shapes', contributes.shapes ?? [], staged.shapes.map((s) => s.type)],
      ['commands', contributes.commands ?? [], staged.commands.map((c) => c.name)],
      ['decorators', contributes.decorators ?? [], staged.decorators.map((d) => d.name)],
      ['attributes', contributes.attributes ?? [], staged.attributes.map((a) => a.name)],
    ];

    for (const [category, declaredList, registeredList] of pairs) {
      const declaredSorted = [...declaredList].sort();
      const registeredSorted = [...registeredList].sort();
      if (
        declaredSorted.length !== registeredSorted.length ||
        declaredSorted.some((val, idx) => val !== registeredSorted[idx])
      ) {
        const declaredDesc = `${category}=[${declaredSorted.join(', ')}]`;
        const registeredDesc = `${category}=[${registeredSorted.join(', ')}]`;
        throw new Error(
          `plugin manifest mismatch: ${pluginName} (declared: ${declaredDesc}, registered: ${registeredDesc})`,
        );
      }
    }
  }
}
