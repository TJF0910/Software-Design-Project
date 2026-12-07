# Phase 1 (`final`) vs Phase 2 (`HEAD`) 代码度量报告

> 由 `scripts/metrics.ts` 从 Git 历史自动生成（依赖包与构建产物已排除，CLI 与 VSCode 扩展分开统计）。

## 1. CLI 范围分类汇总与增量对比

| 类别 | `final` 文件数 | `HEAD` 文件数 | `final` 行数 | `HEAD` 行数 | 行数增量 | `final` 圈复杂度 | `HEAD` 圈复杂度 | 复杂度增量 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 内核 (Kernel) | 38 | 47 | 2651 | 2843 | +192 | 356 | 399 | +43 |
| 装配处 / 宿主 (Host & Assembly) | 1 | 6 | 5 | 754 | +749 | 1 | 105 | +104 |
| 插件 (Plugins) | 0 | 12 | 0 | 460 | +460 | 0 | 64 | +64 |

## 2. VSCode 扩展（单独列出，不计入 CLI 重构增量）

- 文件数：4
- 总行数：234
- 圈复杂度合计：39

## 3. `HEAD` 文件明细

| 文件路径 | 类别 | 行数 | 圈复杂度 |
|---|---|---:|---:|
| `plugins/command-dir/DirCommand.ts` | plugins | 43 | 8 |
| `plugins/command-dir/DirectoryReader.ts` | plugins | 10 | 1 |
| `plugins/command-dir/index.ts` | plugins | 26 | 1 |
| `plugins/command-dir/NodeDirectoryAdapter.ts` | plugins | 28 | 6 |
| `plugins/command-stats/index.ts` | plugins | 19 | 1 |
| `plugins/command-stats/StatsCommand.ts` | plugins | 51 | 8 |
| `plugins/shape-box/BoxAttributeHandler.ts` | plugins | 62 | 10 |
| `plugins/shape-box/BoxShape.ts` | plugins | 64 | 4 |
| `plugins/shape-box/BoxTypeDecorator.ts` | plugins | 14 | 3 |
| `plugins/shape-box/index.ts` | plugins | 72 | 10 |
| `plugins/tree-star/index.ts` | plugins | 15 | 1 |
| `plugins/tree-star/ModifiedStarDecorator.ts` | plugins | 56 | 11 |
| `src/builtin/BuiltinCommandsPlugin.ts` | host | 168 | 2 |
| `src/builtin/BuiltinShapesPlugin.ts` | host | 207 | 20 |
| `src/cli/assembled.ts` | host | 26 | 1 |
| `src/cli/index.ts` | host | 36 | 5 |
| `src/cli/Repl.ts` | kernel | 67 | 9 |
| `src/command/AddToCommand.ts` | kernel | 50 | 5 |
| `src/command/BackCommand.ts` | kernel | 35 | 2 |
| `src/command/CanvasCommand.ts` | kernel | 32 | 3 |
| `src/command/Command.ts` | kernel | 16 | 1 |
| `src/command/CommandDispatcher.ts` | kernel | 39 | 3 |
| `src/command/CommandHistory.ts` | kernel | 53 | 8 |
| `src/command/CommandTokenizer.ts` | kernel | 50 | 14 |
| `src/command/CreateCommand.ts` | kernel | 61 | 11 |
| `src/command/DeleteCommand.ts` | kernel | 38 | 4 |
| `src/command/EditorContext.ts` | kernel | 107 | 4 |
| `src/command/FrontCommand.ts` | kernel | 35 | 2 |
| `src/command/GroupCommand.ts` | kernel | 89 | 15 |
| `src/command/HelpCommand.ts` | kernel | 23 | 3 |
| `src/command/InitCommand.ts` | kernel | 38 | 8 |
| `src/command/MoveCommand.ts` | kernel | 49 | 6 |
| `src/command/ReadCommand.ts` | kernel | 33 | 2 |
| `src/command/RedoCommand.ts` | kernel | 19 | 1 |
| `src/command/SaveCommand.ts` | kernel | 35 | 5 |
| `src/command/ScaleCommand.ts` | kernel | 41 | 5 |
| `src/command/SetCommand.ts` | kernel | 71 | 13 |
| `src/command/ShowCommand.ts` | kernel | 23 | 2 |
| `src/command/TreeCommand.ts` | kernel | 23 | 2 |
| `src/command/UndoableCommand.ts` | kernel | 10 | 1 |
| `src/command/UndoCommand.ts` | kernel | 19 | 1 |
| `src/command/UngroupCommand.ts` | kernel | 74 | 10 |
| `src/host/PluginHost.ts` | host | 163 | 36 |
| `src/io/FileStorage.ts` | kernel | 20 | 3 |
| `src/io/SvgParser.ts` | kernel | 248 | 57 |
| `src/io/SvgSerializer.ts` | kernel | 27 | 3 |
| `src/loader/PluginLoader.ts` | host | 154 | 41 |
| `src/model/CircleShape.ts` | kernel | 98 | 9 |
| `src/model/EllipseShape.ts` | kernel | 114 | 11 |
| `src/model/GroupShape.ts` | kernel | 134 | 16 |
| `src/model/LineShape.ts` | kernel | 116 | 11 |
| `src/model/RectShape.ts` | kernel | 114 | 11 |
| `src/model/Shape.ts` | kernel | 208 | 33 |
| `src/model/SvgDocument.ts` | kernel | 280 | 46 |
| `src/model/TextShape.ts` | kernel | 95 | 8 |
| `src/plugin/AttributeHandler.ts` | kernel | 20 | 4 |
| `src/plugin/AttributeHandlerRegistry.ts` | kernel | 50 | 18 |
| `src/plugin/CommandDefinition.ts` | kernel | 11 | 2 |
| `src/plugin/CommandRegistry.ts` | kernel | 32 | 5 |
| `src/plugin/EditorEvent.ts` | kernel | 12 | 1 |
| `src/plugin/Plugin.ts` | kernel | 20 | 2 |
| `src/plugin/ShapeProvider.ts` | kernel | 13 | 2 |
| `src/plugin/ShapeRegistry.ts` | kernel | 59 | 11 |
| `src/plugin/TreeDecorator.ts` | kernel | 14 | 1 |
| `src/plugin/TreeDecoratorRegistry.ts` | kernel | 28 | 5 |
| `vscode-svg-extension/src/extension.ts` | vscode | 25 | 1 |
| `vscode-svg-extension/src/SvgDocumentSymbolProvider.ts` | vscode | 42 | 3 |
| `vscode-svg-extension/src/SvgFileDecorationProvider.ts` | vscode | 35 | 4 |
| `vscode-svg-extension/src/SvgOutlineParser.ts` | vscode | 132 | 31 |
