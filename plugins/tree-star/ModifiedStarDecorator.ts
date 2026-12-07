import { SvgSerializer } from '../../src/io/SvgSerializer.ts';
import type { Shape } from '../../src/model/Shape.ts';
import type { SvgDocument } from '../../src/model/SvgDocument.ts';
import type { EditorEvent } from '../../src/plugin/EditorEvent.ts';
import type { TreeDecorator, TreeNodeInfo } from '../../src/plugin/TreeDecorator.ts';

export class ModifiedStarDecorator implements TreeDecorator {
  public readonly name = 'modified-star';
  private savedDocumentXml: string | null = null;
  private savedShapeXmlMap: Map<string, string> = new Map();
  private readonly serializer = new SvgSerializer();

  public handleEvent(event: EditorEvent): void {
    if (
      event.type === 'document-init' ||
      event.type === 'document-read' ||
      event.type === 'document-saved'
    ) {
      this.captureBaseline(event.document);
    }
  }

  public decorate(node: TreeNodeInfo): string | null {
    if (this.savedDocumentXml === null) {
      return null;
    }

    if (node.isRoot) {
      const currentXml = this.serializer.serialize(node.document);
      return currentXml !== this.savedDocumentXml ? '*' : null;
    }

    if (node.shape) {
      const currentShapeXml = node.shape.toSvgLines('').join('\n');
      const savedShapeXml = this.savedShapeXmlMap.get(node.shape.getId());
      return currentShapeXml !== savedShapeXml ? '*' : null;
    }

    return null;
  }

  private captureBaseline(doc: SvgDocument): void {
    this.savedDocumentXml = this.serializer.serialize(doc);
    this.savedShapeXmlMap = new Map();
    const visit = (shapes: readonly Shape[]): void => {
      for (const shape of shapes) {
        this.savedShapeXmlMap.set(shape.getId(), shape.toSvgLines('').join('\n'));
        if (shape.isContainer()) {
          visit(shape.getChildren());
        }
      }
    };
    visit(doc.getChildren());
  }
}
