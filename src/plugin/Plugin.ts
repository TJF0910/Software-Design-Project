import type { AttributeHandler } from './AttributeHandler.ts';
import type { CommandDefinition } from './CommandDefinition.ts';
import type { EditorEventListener } from './EditorEvent.ts';
import type { ShapeProvider } from './ShapeProvider.ts';
import type { TreeDecorator } from './TreeDecorator.ts';

export interface PluginContext {
  registerShape(provider: ShapeProvider): void;
  registerCommand(definition: CommandDefinition): void;
  registerTreeDecorator(decorator: TreeDecorator): void;
  registerAttributeHandler(handler: AttributeHandler): void;
  onEditorEvent(listener: EditorEventListener): void;
  getOptions<T = Record<string, unknown>>(): T;
}

export interface Plugin {
  readonly name?: string;
  activate(context: PluginContext): void;
}
