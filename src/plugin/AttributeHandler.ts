import type { Shape } from '../model/Shape.ts';

export interface AttributeContext {
  getShape(id: string): Shape;
}

export interface AttributeUndoableEdit {
  undo(): void;
  redo(): void;
  feedback?: string;
  undoFeedback?: string;
}

export interface AttributeHandler {
  readonly name: string;
  readonly priority?: number;
  handles(shape: Shape, attr: string, ctx: AttributeContext): boolean;
  apply(shape: Shape, attr: string, value: string, ctx: AttributeContext): AttributeUndoableEdit;
}
