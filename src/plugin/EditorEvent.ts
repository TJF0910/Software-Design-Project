import type { SvgDocument } from '../model/SvgDocument.ts';

export type EditorEvent =
  | { type: 'document-init'; document: SvgDocument }
  | { type: 'document-read'; document: SvgDocument }
  | { type: 'document-saved'; document: SvgDocument }
  | { type: 'command-executed'; commandName: string; isUndoable: boolean; document: SvgDocument | null }
  | { type: 'command-undone'; document: SvgDocument | null }
  | { type: 'command-redone'; document: SvgDocument | null };

export type EditorEventListener = (event: EditorEvent) => void;
