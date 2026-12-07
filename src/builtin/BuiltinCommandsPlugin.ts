import { AddToCommand } from '../command/AddToCommand.ts';
import { BackCommand } from '../command/BackCommand.ts';
import { CanvasCommand } from '../command/CanvasCommand.ts';
import { CreateCommand } from '../command/CreateCommand.ts';
import { DeleteCommand } from '../command/DeleteCommand.ts';
import { FrontCommand } from '../command/FrontCommand.ts';
import { GroupCommand } from '../command/GroupCommand.ts';
import { HelpCommand } from '../command/HelpCommand.ts';
import { InitCommand } from '../command/InitCommand.ts';
import { MoveCommand } from '../command/MoveCommand.ts';
import { ReadCommand } from '../command/ReadCommand.ts';
import { RedoCommand } from '../command/RedoCommand.ts';
import { SaveCommand } from '../command/SaveCommand.ts';
import { ScaleCommand } from '../command/ScaleCommand.ts';
import { SetCommand } from '../command/SetCommand.ts';
import { ShowCommand } from '../command/ShowCommand.ts';
import { TreeCommand } from '../command/TreeCommand.ts';
import { UndoCommand } from '../command/UndoCommand.ts';
import { UngroupCommand } from '../command/UngroupCommand.ts';
import type { CommandDefinition } from '../plugin/CommandDefinition.ts';
import type { Plugin, PluginContext } from '../plugin/Plugin.ts';

export class BuiltinCommandsPlugin implements Plugin {
  public readonly name = 'builtin-commands';

  public activate(context: PluginContext): void {
    const definitions: CommandDefinition[] = [
      {
        name: 'init',
        usage: 'init [w] [h]',
        description: 'Create empty canvas (default 800x600)',
        category: 'document',
        create: (ctx, args) => new InitCommand(ctx, args),
      },
      {
        name: 'read',
        usage: 'read <file.svg>',
        description: 'Read SVG file as current document',
        category: 'document',
        create: (ctx, args) => new ReadCommand(ctx, args),
      },
      {
        name: 'save',
        usage: 'save [file.svg]',
        description: 'Save current document',
        category: 'document',
        create: (ctx, args) => new SaveCommand(ctx, args),
      },
      {
        name: 'canvas',
        usage: 'canvas [w] [h]',
        description: 'Show or update canvas dimensions',
        category: 'document',
        create: (ctx, args) => new CanvasCommand(ctx, args),
      },
      {
        name: 'create',
        usage: 'create <type> <id> [params...] [in <gid>]',
        description: 'Create a shape or container',
        category: 'edit',
        create: (ctx, args) => new CreateCommand(ctx, args),
      },
      {
        name: 'delete',
        usage: 'delete <id>',
        description: 'Delete shape or container subtree',
        category: 'edit',
        create: (ctx, args) => new DeleteCommand(ctx, args),
      },
      {
        name: 'move',
        usage: 'move <id> <dx> <dy>',
        description: 'Translate shape or container',
        category: 'edit',
        create: (ctx, args) => new MoveCommand(ctx, args),
      },
      {
        name: 'scale',
        usage: 'scale <id> <factor>',
        description: 'Scale shape or container uniformly',
        category: 'edit',
        create: (ctx, args) => new ScaleCommand(ctx, args),
      },
      {
        name: 'set',
        usage: 'set <id> <attr> <value>',
        description: 'Set shape attribute',
        category: 'edit',
        create: (ctx, args) => new SetCommand(ctx, args),
      },
      {
        name: 'group',
        usage: 'group <newGid> <id1> <id2>...',
        description: 'Group existing shapes into new <g>',
        category: 'edit',
        create: (ctx, args) => new GroupCommand(ctx, args),
      },
      {
        name: 'ungroup',
        usage: 'ungroup <gid>',
        description: 'Dissolve non-top-level <g>',
        category: 'edit',
        create: (ctx, args) => new UngroupCommand(ctx, args),
      },
      {
        name: 'addto',
        usage: 'addto <gid> <id>',
        description: 'Move existing shape into <g>',
        category: 'edit',
        create: (ctx, args) => new AddToCommand(ctx, args),
      },
      {
        name: 'front',
        usage: 'front <id>',
        description: 'Move shape to front of parent',
        category: 'edit',
        create: (ctx, args) => new FrontCommand(ctx, args),
      },
      {
        name: 'back',
        usage: 'back <id>',
        description: 'Move shape to back of parent',
        category: 'edit',
        create: (ctx, args) => new BackCommand(ctx, args),
      },
      {
        name: 'tree',
        usage: 'tree [id]',
        description: 'Show document or subtree structure',
        category: 'display',
        create: (ctx, args) => new TreeCommand(ctx, args),
      },
      {
        name: 'show',
        usage: 'show <id>',
        description: 'Show shape attribute details',
        category: 'display',
        create: (ctx, args) => new ShowCommand(ctx, args),
      },
      {
        name: 'undo',
        usage: 'undo',
        description: 'Undo last edit command',
        category: 'display',
        create: (ctx) => new UndoCommand(ctx),
      },
      {
        name: 'redo',
        usage: 'redo',
        description: 'Redo last undone command',
        category: 'display',
        create: (ctx) => new RedoCommand(ctx),
      },
      {
        name: 'help',
        usage: 'help',
        description: 'Show this help message',
        category: 'display',
        create: (ctx) => new HelpCommand(ctx),
      },
    ];

    for (const def of definitions) {
      context.registerCommand(def);
    }
  }
}
