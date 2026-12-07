import { FileStorage } from '../io/FileStorage.ts';
import { SvgParser } from '../io/SvgParser.ts';
import { SvgSerializer } from '../io/SvgSerializer.ts';
import type { SvgDocument } from '../model/SvgDocument.ts';
import { AttributeHandlerRegistry } from '../plugin/AttributeHandlerRegistry.ts';
import { CommandRegistry } from '../plugin/CommandRegistry.ts';
import type { EditorEvent, EditorEventListener } from '../plugin/EditorEvent.ts';
import { ShapeRegistry } from '../plugin/ShapeRegistry.ts';
import { TreeDecoratorRegistry } from '../plugin/TreeDecoratorRegistry.ts';
import { CommandHistory } from './CommandHistory.ts';

export class EditorContext {
  private document: SvgDocument | null = null;
  private readonly history: CommandHistory;
  private readonly shapeRegistry: ShapeRegistry;
  private readonly commandRegistry: CommandRegistry;
  private readonly treeDecoratorRegistry: TreeDecoratorRegistry;
  private readonly attributeHandlerRegistry: AttributeHandlerRegistry;
  private readonly parser: SvgParser;
  private readonly serializer: SvgSerializer;
  private readonly storage: FileStorage;
  private readonly eventListeners: EditorEventListener[] = [];

  public constructor(
    storage: FileStorage = new FileStorage(),
    shapeRegistry: ShapeRegistry = new ShapeRegistry(),
    commandRegistry: CommandRegistry = new CommandRegistry(),
    treeDecoratorRegistry: TreeDecoratorRegistry = new TreeDecoratorRegistry(),
    attributeHandlerRegistry: AttributeHandlerRegistry = new AttributeHandlerRegistry(),
    serializer: SvgSerializer = new SvgSerializer(),
    history: CommandHistory = new CommandHistory(),
  ) {
    this.storage = storage;
    this.shapeRegistry = shapeRegistry;
    this.commandRegistry = commandRegistry;
    this.treeDecoratorRegistry = treeDecoratorRegistry;
    this.attributeHandlerRegistry = attributeHandlerRegistry;
    this.parser = new SvgParser(shapeRegistry);
    this.serializer = serializer;
    this.history = history;
  }

  public getDocument(): SvgDocument | null {
    return this.document;
  }

  public setDocument(document: SvgDocument): void {
    this.document = document;
  }

  public requireDocument(): SvgDocument {
    if (!this.document) {
      throw new Error("no document. use 'init' or 'read' first");
    }
    return this.document;
  }

  public getHistory(): CommandHistory {
    return this.history;
  }

  public getShapeRegistry(): ShapeRegistry {
    return this.shapeRegistry;
  }

  public getCommandRegistry(): CommandRegistry {
    return this.commandRegistry;
  }

  public getTreeDecoratorRegistry(): TreeDecoratorRegistry {
    return this.treeDecoratorRegistry;
  }

  public getAttributeHandlerRegistry(): AttributeHandlerRegistry {
    return this.attributeHandlerRegistry;
  }

  public getParser(): SvgParser {
    return this.parser;
  }

  public getSerializer(): SvgSerializer {
    return this.serializer;
  }

  public getStorage(): FileStorage {
    return this.storage;
  }

  public addEventListener(listener: EditorEventListener): void {
    this.eventListeners.push(listener);
  }

  public removeEventListener(listener: EditorEventListener): void {
    const idx = this.eventListeners.indexOf(listener);
    if (idx !== -1) {
      this.eventListeners.splice(idx, 1);
    }
  }

  public emitEvent(event: EditorEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }
}
