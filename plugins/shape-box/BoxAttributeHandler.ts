import type { Shape } from '../../src/model/Shape.ts';
import type {
  AttributeContext,
  AttributeHandler,
  AttributeUndoableEdit,
} from '../../src/plugin/AttributeHandler.ts';
import { BoxShape } from './BoxShape.ts';

export class BoxAttributeHandler implements AttributeHandler {
  public readonly name = 'box-attributes';
  public readonly priority = 10;

  public handles(shape: Shape, attr: string): boolean {
    return shape instanceof BoxShape && (attr === 'fill' || attr === 'label');
  }

  public apply(
    shape: Shape,
    attr: string,
    value: string,
    ctx: AttributeContext,
  ): AttributeUndoableEdit {
    if (!(shape instanceof BoxShape)) {
      throw new Error(`not a box: ${shape.getId()}`);
    }

    if (attr === 'fill') {
      const rect = ctx.getShape(shape.getRectId());
      const prevFill = rect.getAttribute('fill') ?? '';
      rect.setAttribute('fill', value);
      return {
        feedback: `box#${shape.getId()} fill propagated to ${rect.getId()}`,
        undoFeedback: `box#${shape.getId()} fill restored`,
        undo: () => {
          rect.setAttribute('fill', prevFill);
        },
        redo: () => {
          rect.setAttribute('fill', value);
        },
      };
    }

    if (attr === 'label') {
      const label = ctx.getShape(shape.getLabelId());
      const prevText = label.getAttribute('text') ?? '';
      label.setAttribute('text', value);
      return {
        feedback: `box#${shape.getId()} label updated: "${value}"`,
        undoFeedback: `box#${shape.getId()} label restored: "${prevText}"`,
        undo: () => {
          label.setAttribute('text', prevText);
        },
        redo: () => {
          label.setAttribute('text', value);
        },
      };
    }

    throw new Error(`unknown attribute: ${attr}`);
  }
}
