import * as readline from 'node:readline';
import type { Readable, Writable } from 'node:stream';
import { CommandDispatcher } from '../command/CommandDispatcher.ts';
import { EditorContext } from '../command/EditorContext.ts';

export class Repl {
  private readonly dispatcher: CommandDispatcher;
  private readonly input: Readable;
  private readonly output: Writable;

  public constructor(
    dispatcher: CommandDispatcher = new CommandDispatcher(new EditorContext()),
    input: Readable = process.stdin,
    output: Writable = process.stdout,
  ) {
    this.dispatcher = dispatcher;
    this.input = input;
    this.output = output;
  }

  public start(): void {
    const rl = readline.createInterface({
      input: this.input,
      output: this.output,
      terminal: Boolean((this.input as NodeJS.ReadStream).isTTY),
    });

    let closed = false;

    this.output.write("svg-editor 0.1 — type 'help' for commands\n");
    rl.setPrompt('svg> ');
    rl.prompt();

    rl.on('line', (line: string) => {
      if (closed) {
        return;
      }

      const trimmed = line.trim();
      if (trimmed === 'exit' || trimmed === 'quit') {
        closed = true;
        rl.close();
        return;
      }

      try {
        const result = this.dispatcher.executeLine(line);
        if (result !== null && result !== '') {
          this.output.write(`${result}\n`);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        this.output.write(`error: ${message}\n`);
      }

      if (!closed) {
        rl.prompt();
      }
    });

    rl.on('close', () => {
      closed = true;
      this.output.write('\n');
    });
  }
}
