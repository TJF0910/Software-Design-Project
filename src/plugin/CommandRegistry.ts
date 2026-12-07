import type { CommandDefinition } from './CommandDefinition.ts';

export class CommandRegistry {
  private readonly definitions: Map<string, CommandDefinition> = new Map();

  public register(definition: CommandDefinition): void {
    if (!definition || typeof definition.name !== 'string' || definition.name.trim() === '') {
      throw new Error('invalid CommandDefinition: missing name');
    }
    if (this.definitions.has(definition.name)) {
      throw new Error(`duplicate registration: commands/${definition.name}`);
    }
    this.definitions.set(definition.name, definition);
  }

  public unregister(name: string): void {
    this.definitions.delete(name);
  }

  public has(name: string): boolean {
    return this.definitions.has(name);
  }

  public get(name: string): CommandDefinition | undefined {
    return this.definitions.get(name);
  }

  public list(): readonly CommandDefinition[] {
    return [...this.definitions.values()];
  }
}
