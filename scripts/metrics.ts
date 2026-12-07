import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

interface FileMetrics {
  path: string;
  category: 'kernel' | 'host' | 'plugins' | 'vscode';
  lines: number;
  complexity: number;
}

function classifyPath(filePath: string): 'kernel' | 'host' | 'plugins' | 'vscode' | null {
  const norm = filePath.replace(/\\/g, '/');
  if (!norm.endsWith('.ts')) {
    return null;
  }
  if (norm.startsWith('vscode-svg-extension/src/')) {
    return 'vscode';
  }
  if (norm.startsWith('plugins/')) {
    return 'plugins';
  }
  if (
    norm.startsWith('src/host/') ||
    norm.startsWith('src/loader/') ||
    norm.startsWith('src/builtin/') ||
    norm === 'src/cli/index.ts' ||
    norm === 'src/cli/assembled.ts'
  ) {
    return 'host';
  }
  if (norm.startsWith('src/')) {
    return 'kernel';
  }
  return null;
}

function estimateComplexity(content: string): number {
  const stripped = content
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '');
  const branchTokens = stripped.match(/\b(if|else\s+if|for|while|case|catch|\?\?)\b|&&|\|\||\?/g);
  return 1 + (branchTokens ? branchTokens.length : 0);
}

function collectAtRef(ref: string): FileMetrics[] {
  const rawList = execSync(`git ls-tree -r --name-only ${ref}`, { encoding: 'utf-8' });
  const files = rawList
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const results: FileMetrics[] = [];
  for (const filePath of files) {
    const category = classifyPath(filePath);
    if (!category) {
      continue;
    }
    const content = execSync(`git show ${ref}:${filePath}`, { encoding: 'utf-8' });
    const lines = content.split(/\r?\n/).length;
    const complexity = estimateComplexity(content);
    results.push({ path: filePath, category, lines, complexity });
  }
  return results;
}

function summarize(items: FileMetrics[], category: FileMetrics['category']): {
  files: number;
  lines: number;
  complexity: number;
} {
  const filtered = items.filter((i) => i.category === category);
  return {
    files: filtered.length,
    lines: filtered.reduce((sum, i) => sum + i.lines, 0),
    complexity: filtered.reduce((sum, i) => sum + i.complexity, 0),
  };
}

function main(): void {
  const baseRef = 'final';
  const targetRef = 'HEAD';

  const baseMetrics = collectAtRef(baseRef);
  const headMetrics = collectAtRef(targetRef);

  const categories: Array<{ key: FileMetrics['category']; label: string }> = [
    { key: 'kernel', label: '内核 (Kernel)' },
    { key: 'host', label: '装配处 / 宿主 (Host & Assembly)' },
    { key: 'plugins', label: '插件 (Plugins)' },
  ];

  const lines: string[] = [
    '# Phase 1 (`final`) vs Phase 2 (`HEAD`) 代码度量报告',
    '',
    '> 由 `scripts/metrics.ts` 从 Git 历史自动生成（依赖包与构建产物已排除，CLI 与 VSCode 扩展分开统计）。',
    '',
    '## 1. CLI 范围分类汇总与增量对比',
    '',
    '| 类别 | `final` 文件数 | `HEAD` 文件数 | `final` 行数 | `HEAD` 行数 | 行数增量 | `final` 圈复杂度 | `HEAD` 圈复杂度 | 复杂度增量 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ];

  for (const { key, label } of categories) {
    const b = summarize(baseMetrics, key);
    const h = summarize(headMetrics, key);
    const dLines = h.lines - b.lines;
    const dComp = h.complexity - b.complexity;
    lines.push(
      `| ${label} | ${b.files} | ${h.files} | ${b.lines} | ${h.lines} | ${dLines >= 0 ? `+${dLines}` : dLines} | ${b.complexity} | ${h.complexity} | ${dComp >= 0 ? `+${dComp}` : dComp} |`,
    );
  }

  const vscodeSummary = summarize(headMetrics, 'vscode');
  lines.push(
    '',
    '## 2. VSCode 扩展（单独列出，不计入 CLI 重构增量）',
    '',
    `- 文件数：${vscodeSummary.files}`,
    `- 总行数：${vscodeSummary.lines}`,
    `- 圈复杂度合计：${vscodeSummary.complexity}`,
    '',
    '## 3. `HEAD` 文件明细',
    '',
    '| 文件路径 | 类别 | 行数 | 圈复杂度 |',
    '|---|---|---:|---:|',
  );

  for (const item of headMetrics.sort((a, b) => a.path.localeCompare(b.path))) {
    lines.push(`| \`${item.path}\` | ${item.category} | ${item.lines} | ${item.complexity} |`);
  }

  const outDir = path.resolve('docs/metrics');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'report.md');
  fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf-8');
  console.log(`Generated ${outPath}`);
}

main();
