import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { PluginHost, PluginManifest } from '../host/PluginHost.ts';
import type { Plugin } from '../plugin/Plugin.ts';

interface PluginConfigEntry {
  module: string;
  enabled?: boolean;
  options?: Record<string, unknown>;
}

interface PluginsConfigFile {
  plugins: PluginConfigEntry[];
}

export class PluginLoader {
  private readonly host: PluginHost;

  public constructor(host: PluginHost) {
    this.host = host;
  }

  public async loadFromConfig(configPath: string): Promise<string[]> {
    const errors: string[] = [];
    const absConfigPath = path.resolve(configPath);
    const configDir = path.dirname(absConfigPath);

    let parsed: PluginsConfigFile;
    try {
      const raw = fs.readFileSync(absConfigPath, 'utf-8');
      const data = JSON.parse(raw) as unknown;
      if (!this.isValidConfig(data)) {
        errors.push('error: invalid plugin config');
        return errors;
      }
      parsed = data;
    } catch {
      errors.push('error: invalid plugin config');
      return errors;
    }

    const resolver = createRequire(absConfigPath);

    for (const entry of parsed.plugins) {
      if (entry.enabled === false) {
        continue;
      }

      let resolvedPath: string;
      try {
        if (entry.module.startsWith('./') || entry.module.startsWith('../') || path.isAbsolute(entry.module)) {
          resolvedPath = resolver.resolve(path.resolve(configDir, entry.module));
        } else {
          resolvedPath = resolver.resolve(entry.module);
        }
      } catch {
        errors.push(`error: plugin not found: ${entry.module}`);
        continue;
      }

      let loadedModule: Record<string, unknown>;
      try {
        loadedModule = (await import(pathToFileURL(resolvedPath).href)) as Record<string, unknown>;
      } catch (err: unknown) {
        const reason = err instanceof Error ? err.message : String(err);
        errors.push(`error: plugin failed to activate: ${entry.module} (${reason})`);
        continue;
      }

      const defaultExport = loadedModule['default'] as unknown;
      if (!this.isPlugin(defaultExport)) {
        errors.push(`error: plugin has no default export: ${entry.module}`);
        continue;
      }

      const manifest = this.readManifest(resolvedPath, entry.module);

      try {
        this.host.activatePlugin(defaultExport, entry.options ?? {}, manifest);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`error: ${message}`);
      }
    }

    return errors;
  }

  private isValidConfig(data: unknown): data is PluginsConfigFile {
    if (!data || typeof data !== 'object') {
      return false;
    }
    const obj = data as Record<string, unknown>;
    if (!Array.isArray(obj['plugins'])) {
      return false;
    }
    for (const item of obj['plugins']) {
      if (!item || typeof item !== 'object') {
        return false;
      }
      const entry = item as Record<string, unknown>;
      if (typeof entry['module'] !== 'string' || entry['module'].trim() === '') {
        return false;
      }
      if (entry['enabled'] !== undefined && typeof entry['enabled'] !== 'boolean') {
        return false;
      }
      if (
        entry['options'] !== undefined &&
        (typeof entry['options'] !== 'object' || entry['options'] === null || Array.isArray(entry['options']))
      ) {
        return false;
      }
    }
    return true;
  }

  private isPlugin(value: unknown): value is Plugin {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as Plugin).activate === 'function'
    );
  }

  private readManifest(resolvedModulePath: string, fallbackName: string): PluginManifest | undefined {
    let dir = path.dirname(resolvedModulePath);
    for (let depth = 0; depth < 4; depth += 1) {
      const pkgPath = path.join(dir, 'package.json');
      if (fs.existsSync(pkgPath)) {
        try {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as Record<string, unknown>;
          if (pkg['contributes'] && typeof pkg['contributes'] === 'object') {
            return {
              name: typeof pkg['name'] === 'string' ? pkg['name'] : fallbackName,
              contributes: pkg['contributes'] as PluginManifest['contributes'],
            };
          }
        } catch {
          return undefined;
        }
      }
      const parent = path.dirname(dir);
      if (parent === dir) {
        break;
      }
      dir = parent;
    }
    return undefined;
  }
}
