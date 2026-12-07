import { Command } from './Command.ts';

export class HelpCommand extends Command {
  public execute(): string {
    return [
      'Document commands (disable undo/redo):',
      '  init [w] [h]                           Create empty canvas (default 800x600)',
      '  read <file.svg>                        Read SVG file as current document',
      '  save [file.svg]                        Save current document',
      '  canvas [w] [h]                         Show or update canvas dimensions',
      '',
      'Edit commands (undoable):',
      '  create rect <id> <x> <y> <w> <h> [fill] [in <gid>]',
      '  create circle <id> <cx> <cy> <r> [fill] [in <gid>]',
      '  create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <gid>]',
      '  create line <id> <x1> <y1> <x2> <y2> [stroke] [in <gid>]',
      '  create text <id> <x> <y> "content" [in <gid>]',
      '  create g <id> [in <gid>]',
      '  delete <id>                            Delete shape (or container subtree)',
      '  move <id> <dx> <dy>                    Translate shape or container',
      '  scale <id> <factor>                    Scale shape or container uniformly',
      '  set <id> <attr> <value>                Set shape attribute',
      '  group <newGid> <id1> <id2>...          Group existing shapes into new <g>',
      '  ungroup <gid>                          Dissolve non-top-level <g>',
      '  addto <gid> <id>                       Move existing shape into <g>',
      '  front <id> / back <id>                 Move shape to front or back of parent',
      '',
      'Display & History commands:',
      '  tree [id]                              Show document or subtree structure',
      '  show <id>                              Show shape attribute details',
      '  undo / redo                            Undo or redo last edit command',
      '  help                                   Show this help message',
      '  exit / quit                            Exit the editor',
    ].join('\n');
  }
}
