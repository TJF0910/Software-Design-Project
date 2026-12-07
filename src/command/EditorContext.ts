import { FileStorage } from '../io/FileStorage.ts';
import { SvgParser } from '../io/SvgParser.ts';
import { SvgSerializer } from '../io/SvgSerializer.ts';
import { ShapeFactory } from '../model/ShapeFactory.ts';
import type { SvgDocument } from '../model/SvgDocument.ts';
import { CommandHistory } from './CommandHistory.ts';

export class EditorContext {
  private document: SvgDocument | null = null;
  private readonly history: CommandHistory;
  private readonly shapeFactory: ShapeFactory;
  private readonly parser: SvgParser;
  private readonly serializer: SvgSerializer;
  private readonly storage: FileStorage;

  public constructor(
    storage: FileStorage = new FileStorage(),
    shapeFactory: ShapeFactory = new ShapeFactory(),
    parser: SvgParser = new SvgParser(shapeFactory),
    serializer: SvgSerializer = new SvgSerializer(),
    history: CommandHistory = new CommandHistory(),
  ) {
    this.storage = storage;
    this.shapeFactory = shapeFactory;
    this.parser = parser;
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

  public getShapeFactory(): ShapeFactory {
    return this.shapeFactory;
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
}
