import { GroupShape } from '../model/GroupShape.ts';
import type { Shape } from '../model/Shape.ts';
import type { RemovedShapeInfo } from '../model/SvgDocument.ts';
import type { EditorContext } from './EditorContext.ts';
import { UndoableCommand } from './UndoableCommand.ts';

export class GroupCommand extends UndoableCommand {
  private readonly context: EditorContext;
  private readonly args: string[];
  private newGroupId = '';
  private originalEntries: RemovedShapeInfo[] = [];

  public constructor(context: EditorContext, args: string[]) {
    super();
    this.context = context;
    this.args = args;
  }

  public execute(): string {
    if (this.args.length < 2) {
      throw new Error('usage: group <newGid> <id1> [id2...]');
    }
    const doc = this.context.requireDocument();
    const newGid = this.args[0];
    const targetIds = this.args.slice(1);

    if (doc.hasId(newGid)) {
      throw new Error(`id already exists: ${newGid}`);
    }

    const seen = new Set<string>();
    const targets: Shape[] = [];
    for (const id of targetIds) {
      if (seen.has(id)) {
        throw new Error(`duplicate shape id in group: ${id}`);
      }
      seen.add(id);
      targets.push(doc.getShape(id));
    }

    for (const candidate of targets) {
      if (candidate instanceof GroupShape) {
        for (const other of targets) {
          if (other !== candidate && candidate.containsDescendant(other)) {
            throw new Error(`cannot group a container into its own descendant: ${candidate.getId()}`);
          }
        }
      }
    }

    const firstShape = targets[0];
    const firstParent = firstShape.getParent();
    const insertParent = firstParent instanceof GroupShape ? firstParent : null;
    const insertIndex = doc.getIndexInParent(firstShape);

    const removedInfos: RemovedShapeInfo[] = [];
    for (const target of targets) {
      removedInfos.push(doc.removeShape(target.getId()));
    }

    const group = new GroupShape(newGid);
    for (const info of removedInfos) {
      group.addChild(info.shape);
    }

    doc.insertShapeIntoParent(group, insertParent, insertIndex);
    this.newGroupId = newGid;
    this.originalEntries = removedInfos;

    return `g#${newGid} created with ${targets.length} children`;
  }

  public undo(): string {
    const doc = this.context.requireDocument();
    doc.removeShape(this.newGroupId);

    for (let i = this.originalEntries.length - 1; i >= 0; i -= 1) {
      const info = this.originalEntries[i];
      info.shape.setParent(null);
    }

    for (const info of this.originalEntries) {
      doc.insertShapeIntoParent(info.shape, info.parent, info.index);
    }

    return `g#${this.newGroupId} ungrouped`;
  }
}
