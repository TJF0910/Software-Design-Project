import { RectShape } from '../../src/model/RectShape.ts';
import { TextShape } from '../../src/model/TextShape.ts';
import type { Plugin, PluginContext } from '../../src/plugin/Plugin.ts';
import { BoxAttributeHandler } from './BoxAttributeHandler.ts';
import { BoxShape } from './BoxShape.ts';
import { BoxTypeDecorator } from './BoxTypeDecorator.ts';

function parseNum(raw: string, name: string): number {
  const val = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(val)) {
    throw new Error(`invalid number for ${name}: ${raw}`);
  }
  return val;
}

function parseNonNeg(raw: string, name: string): number {
  const val = parseNum(raw, name);
  if (val < 0) {
    throw new Error(`${name} must be non-negative`);
  }
  return val;
}

export class BoxPlugin implements Plugin {
  public readonly name = '@svgframe/plugin-shape-box';

  public activate(context: PluginContext): void {
    const options = context.getOptions<{ fill?: string }>();
    const defaultFill = typeof options.fill === 'string' ? options.fill : '#4a90d9';

    context.registerShape({
      type: 'box',
      createFromCli: (id, params) => {
        if (params.length !== 5) {
          throw new Error('usage: create box <id> <x> <y> <w> <h> "<title>" [in <containerId>]');
        }
        const x = parseNum(params[0], 'x');
        const y = parseNum(params[1], 'y');
        const w = parseNonNeg(params[2], 'width');
        const h = parseNonNeg(params[3], 'height');
        const title = params[4];

        const box = new BoxShape(id);
        const rect = new RectShape(box.getRectId(), x, y, w, h, defaultFill);
        const label = new TextShape(box.getLabelId(), x + 20, y + 35, title);
        box.addChild(rect);
        box.addChild(label);
        return box;
      },
      createFromXml: (id, _attrs, _textContent, children = []) => {
        const box = new BoxShape(id);
        const rectChild = children.find((c) => c.getId() === box.getRectId());
        const labelChild = children.find((c) => c.getId() === box.getLabelId());

        if (!(rectChild instanceof RectShape) || !(labelChild instanceof TextShape)) {
          throw new Error(`invalid box structure for ${id}`);
        }

        for (const child of children) {
          box.addChild(child);
        }
        return box;
      },
    });

    context.registerAttributeHandler(new BoxAttributeHandler());
    context.registerTreeDecorator(new BoxTypeDecorator());
  }
}

export default new BoxPlugin();
