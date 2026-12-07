import type { Shape } from '../model/Shape.ts';

export interface ShapeProvider {
  readonly type: string;
  createFromCli(id: string, params: string[]): Shape;
  createFromXml(
    id: string,
    attrs: Record<string, string>,
    textContent: string,
    children?: Shape[],
  ): Shape;
}
