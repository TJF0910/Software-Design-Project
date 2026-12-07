import type { Command } from '../command/Command.ts';
import type { EditorContext } from '../command/EditorContext.ts';

export interface CommandDefinition {
  readonly name: string;
  readonly usage: string;
  readonly description: string;
  readonly category?: 'document' | 'edit' | 'display' | 'plugin';
  create(context: EditorContext, args: string[]): Command;
}
