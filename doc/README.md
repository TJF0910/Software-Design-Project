# SVG 编辑器（CLI）架构与开发文档

## 1. 架构方案

### 1.1 模块划分

工程采用四层单向分层架构，严格遵循面向对象设计与“一类一文件（文件名 = 类名）”约定：

| 模块目录 | 核心类 | 职责 |
|---|---|---|
| `src/model/` | `SvgDocument`, `Shape`, `GroupShape`, `RectShape`, `CircleShape`, `EllipseShape`, `LineShape`, `TextShape`, `ShapeFactory` | 领域模型与图形树维护。封装画布尺寸、全局 `id` 索引、Composite 组合结构、几何变换与 SVG 片段生成。 |
| `src/io/` | `SvgParser`, `SvgSerializer`, `FileStorage` | 外部 SVG XML 解析（含缺 `id` 自动补全与警告）、SVG 文本序列化、本地文件读写。 |
| `src/command/` | `Command`, `UndoableCommand`, `CommandHistory`, `EditorContext`, `CommandTokenizer`, `CommandDispatcher`, 具体 `*Command` | 命令解析与分发、撤销/重做栈管理、IO 命令后禁撤规则、编辑状态事务控制。 |
| `src/cli/` | `Repl`, `index` | 命令行 REPL 交互循环、注释与空行过滤、统一 `error:` 前缀输出。 |

```plantuml
@startuml
package "src/cli" {
  [Repl]
  [index]
}

package "src/command" {
  [CommandDispatcher]
  [CommandTokenizer]
  [EditorContext]
  [CommandHistory]
  [Command / UndoableCommand]
}

package "src/io" {
  [SvgParser]
  [SvgSerializer]
  [FileStorage]
}

package "src/model" {
  [SvgDocument]
  [ShapeFactory]
  [Shape]
  [GroupShape]
  [LeafShapes]
}

[index] --> [Repl]
[Repl] --> [CommandDispatcher]
[CommandDispatcher] --> [CommandTokenizer]
[CommandDispatcher] --> [EditorContext]
[CommandDispatcher] --> [Command / UndoableCommand]
[EditorContext] --> [CommandHistory]
[EditorContext] --> [SvgDocument]
[EditorContext] --> [SvgParser]
[EditorContext] --> [SvgSerializer]
[EditorContext] --> [FileStorage]
[SvgParser] --> [ShapeFactory]
[SvgParser] --> [SvgDocument]
[SvgSerializer] --> [SvgDocument]
[SvgDocument] --> [Shape]
[GroupShape] --|> [Shape]
[LeafShapes] --|> [Shape]
@enduml
```

### 1.2 设计模式的选择

1. **Composite 模式（`Shape` / `GroupShape` / 叶子图形）**
   - `Shape` 作为抽象组件，定义统一多态接口：`move()`、`scale()`、`setAttribute()`、`formatTreeSummary()`、`formatShow()`、`toSvgLines()`、`countElements()`。
   - `GroupShape` 作为容器节点维护子图形列表，将平移、缩放、元素计数、XML 输出递归委派给子节点；命令层与文档层对容器和叶子图形一视同仁，消除了业务代码中的 `switch(tag)`。
2. **Command 模式（`Command` / `UndoableCommand` / `CommandHistory`）**
   - 所有用户操作均封装为独立命令对象。编辑类命令继承 `UndoableCommand`，在 `execute()` 时记录最小可逆状态（如 `DeleteCommand` 记录原父容器与索引、`SetCommand` 记录旧属性值、`GroupCommand` 记录各成员原归属与索引），从而支持精确的 `undo()` 与 `redo()`。
   - `CommandHistory` 统一管理 `undoStack`、`redoStack` 以及 IO 命令后的 `blockedByIo` 状态门控；文档级命令（`init` / `read` / `save` / `canvas w h`）通过 `resetsHistory()` 与 `blocksUndo()` 声明副作用，无需历史管理器硬编码命令名。
3. **Simple Factory 模式（`ShapeFactory`，标注为待重构点）**
   - 规范允许按名字分派的两处集中在 `CommandDispatcher`（命令名 → 命令类）与 `ShapeFactory`（图形类型名 → 图形类）。
   - 这两处目前采用显式映射/分支，已在架构中标注为**待重构点**：后续插件化阶段（Phase 2）将重构为基于注册表（`ShapeProvider` / `CommandRegistry`）的开放注册机制，使内核无需修改即可接入 `box` 等复合插件图形。

### 1.3 依赖方向规则

模块间严格遵守**单向无环依赖**：

- `cli` → `command`
- `command` → `model`、`io`
- `io` → `model`
- `model` → 不依赖任何内部业务模块（仅依赖语言标准库）

**理由**：`model` 作为核心领域层保持纯净，可独立于 CLI 与文件系统进行单测与复用；`io` 仅负责领域对象与外部 XML/文件之间的转换；`command` 协调领域操作与持久化流程；`cli` 仅作为最外层交互适配器，便于未来替换为 GUI 或 Agent 工具通道。

### 1.4 变化点假设

1. **新增自定义/复合图形类型（如 `box`）**：最可能的变化点。通过 `Shape` 抽象基类与 `ShapeFactory` 集中创建边界隔离，后续只需引入 `ShapeProvider` 注册接口即可在不改动命令与历史逻辑的前提下扩展新图形。
2. **新增 CLI 命令或切换交互通道（批处理脚本 / Agent 调用）**：通过 `Command` 接口与 `CommandDispatcher` 隔离，`Repl` 不含任何业务逻辑，新增命令只需新增一个 `*Command` 类并在分发器注册。
3. **SVG 导入/导出规则扩展（如支持 `transform` 或 `data-kind` 降级）**：通过 `SvgParser` 与 `SvgSerializer` 独立封装 XML 解析与序列化，不影响内存中的 `SvgDocument` 结构。
4. **明确决定不预留的变化点**：本阶段**不预留**跨文档多标签页管理、异步事件总线或细粒度属性级 Memento 快照。单文档上下文与命令级增量逆操作已足够满足 Phase 1 需求，避免过度设计带来的复杂度。

---

## 2. 过程记录

1. **命令失败原子性与状态一致性**：在设计 `GroupCommand` 与 `CreateCommand` 时，若先修改文档再校验后续参数（如容器是否存在、是否把容器编入自身后代），会导致失败命令污染文档状态。因此规定所有校验（`id` 冲突、目标存在性、后代环检测）必须在修改 `SvgDocument` 之前完成，保证“命令失败不改变任何状态”。
2. **IO 命令后禁止 undo 的精细区分**：规范要求 `init` / `read` / `save` / `canvas w h` 后禁止 `undo`/`redo`，直到下一次编辑命令重新解禁。讨论后区分了两种语义：`init` 与 `read` 会替换当前文档，因此调用 `resetsHistory()` 清空栈并置位禁止标志；而 `save` 与 `canvas w h` 仅调用 `blocksUndo()` 置位禁止标志，保留栈内容以便后续新编辑后仍可按正常顺序撤销后续操作。
3. **外部 SVG 缺 `id` 的确定性补全**：`SvgParser` 解析外部文件时，遇到无 `id` 元素调用 `SvgDocument.generateUniqueId(tagName)`，按 `标签名+递增序号` 跳过已有 `id` 生成唯一标识，并将 `warning: assigned id <id> to unnamed <<tag>>` 收集后随命令结果一并输出，确保与典型会话完全一致。
4. **AI 协作迭代流程记录（使用 Gemini 3.8 Flash）**：
   - **提出需求 → AI 给出方案并实现**：向 Gemini 3.8 Flash 提出核心需求（例如基于 Composite + Command 模式的架构设计、Phase 2 四大扩展点与插件加载器隔离等），AI 给出模块划分建议并完成初步代码编写。
   - **人工审查与方案调整**：审查生成的代码与设计后，针对不满意的实现细节提出改进要求——例如：初期讨论扩展点时，要求将 `ShapeFactory` 和 `CommandDispatcher` 中的硬编码分派彻底剥离出内核，并由插件注册表统一接管；针对 `AttributeHandler` 冲突处理，否决了静默覆盖方案，要求改为显式优先级裁决并在同优先级冲突时抛出明确错误。
   - **重新实现 → 运行验证 → 定位并修正错误**：AI 按新方案重构后，通过本地运行 CLI 与自动化测试进行端到端验证。例如在管道输入验证双装配一致性时，运行暴露出 `Repl` 在收到 `exit` 关闭流后仍继续调用 `rl.prompt()` 导致 `ERR_USE_AFTER_CLOSE` 的异常；将报错反馈给 AI 后，由 AI 定位到 `readline` 事件异步触发与 `closed` 状态未同步的根因，在 `Repl.ts` 中补充 `closed` 守卫完成修正，最终通过全部测试。

---

## 3. 一致性自查

1. **模块划分**：实际目录结构为 `src/model/`、`src/io/`、`src/command/`、`src/cli/`，与架构方案完全一致，且每个类独立存放在同名 `.ts` 文件中，无多余模块或游离过程式文件。
2. **依赖方向**：抽样检查各模块顶部 `import` 语句：
   - `src/model/*.ts` 仅相互引用，未引用 `io`、`command`、`cli`；
   - `src/io/*.ts` 仅引用 `src/model/` 与 `node:fs`；
   - `src/command/*.ts` 仅引用 `src/model/` 与 `src/io/`，未引用 `src/cli/`；
   - `src/cli/*.ts` 仅引用 `src/command/` 与 `node:readline`。
   依赖方向规则未被违反。

---

## 4. 质量保证手段

1. **自动化单元测试与集成测试**：使用 Node.js 内置测试框架（`node:test` + `node:assert/strict`）编写了 3 个测试套件共 8 个测试用例：
   - `test/model.test.ts`：验证 Composite 递归平移/缩放、`id` 唯一性校验、未知类型拒绝、`set` 属性白名单校验；
   - `test/io.test.ts`：验证外部 `other.svg` 缺 `id` 自动补全与警告输出、XML 特殊字符转义与序列化/解析 round-trip；
   - `test/commands.test.ts`：完整回放规范第 6 节典型会话、第 6.1 节两节点流程图构建会话，以及 `ungroup`、`addto`、`front`/`back`、`scale` 的正常路径、错误分支与 `undo`/`redo` 状态恢复。
2. **CLI REPL 端到端冒烟验证**：通过管道向 `npm run cli` 输入命令序列，验证了提示符 `svg> `、注释忽略、树形输出及正常退出行为。

---

# Phase 2：插件实践与插件式重构

## 5. 第一部分：VSCode 扩展实践（`vscode-svg-extension/`）

### 5.1 安装、启动与验证步骤

1. 在 VSCode 中打开 `vscode-svg-extension/` 目录，运行 `npm install` 安装类型依赖（`@types/vscode`、`typescript`）并执行 `npm run compile` 编译至 `out/`。
2. 按 `F5` 启动 **Extension Development Host**，在新窗口中打开包含 [example.svg](vscode-svg-extension/examples/example.svg) 的工作区：
   - **文件标记**：Explorer 中 `example.svg` 右侧显示 `[]` 标记，普通文本文件和目录无标记，且文件名与文件内容保持不变。
   - **大纲视图与源码定位**：打开 `example.svg` 后，原生 Outline 视图展示 `svg -> g#flow -> rect#start / line#edge / rect#end / text` 层级；点击 `rect#start` 光标跳转至对应源码行；编辑 XML 时大纲实时更新；输入不完整 XML 时大纲暂时清空，扩展不崩溃。
3. 运行 `npm test`（`vscode-svg-extension/test/outlineParser.test.ts`）可离线验证嵌套分组、无 `id` 元素、编辑更新及不完整 XML 容错。

### 5.2 VSCode 与插件职责及注册调用流程

- **插件职责**：在 `activate(context)` 中实例化 `SvgFileDecorationProvider` 与 `SvgDocumentSymbolProvider`，通过 `vscode.window.registerFileDecorationProvider` 与 `vscode.languages.registerDocumentSymbolProvider` 向宿主注册能力，并将 Disposable 放入 `context.subscriptions`。
- **VSCode 职责**：负责工作区文件系统监听、Explorer 树渲染时机调度、编辑器文本缓冲区管理与 Outline 视图渲染，按需回调 `provideFileDecoration(uri, token)` 与 `provideDocumentSymbols(document, token)`。

### 5.3 设计模式分析（Decorator vs Adapter）

- **与经典 Decorator 模式的对比**：经典 Decorator 通过“包装目标对象并实现同一接口”在运行时增强对象行为；而 `SvgFileDecorationProvider` **并不包装** VSCode 的文件节点对象，而是作为独立策略/数据提供者返回只读元数据 `FileDecoration('[]')`，由 VSCode Explorer 组合渲染。这是一种**非侵入式、声明式的元数据装饰**，避免了修改底层文件模型。
- **与 Adapter 模式的对应关系**：`SvgDocumentSymbolProvider` 扮演了 **Adapter** 角色——将内部纯文本解析器 `SvgOutlineParser` 产出的偏移量树（`SvgOutlineNode`）适配为 VSCode 要求的 `vscode.DocumentSymbol[]` 接口（通过 `document.positionAt` 将字符偏移映射为行列 `Range`）。

### 5.4 Phase 1 代码复用评估

- **可复用思路**：Phase 1 `SvgParser` 的标签状态机、引号跳过与属性正则匹配逻辑可直接借鉴。
- **不可直接复用原因**：Phase 1 `SvgParser` 面向完整 DOM 构树，遇到非法标签即抛异常且不记录源码字符偏移量；而 VSCode Outline 要求**每个节点携带精确的源码 `Range` 与 `selectionRange`**，且在用户键入过程中的**不完整 XML** 状态下必须安全返回空列表而非抛出未捕获异常。因此实现了专用的轻量级 `SvgOutlineParser`（无 `vscode` 运行时依赖，可独立单测）。

---

## 6. 第二部分：CLI 插件式重构

### 6.1 扩展点清单

| 扩展点接口 | 职责 | 内核调用位置（文件名与函数名） | 已有实现 | 禁用可选扩展时的缺省行为 | 违反契约时的报错 |
|---|---|---|---|---|---|
| `ShapeProvider` (`src/plugin/ShapeProvider.ts`) | 定义图形类型的 CLI 创建与 XML 读回 | `ShapeRegistry.createFromCli` / `createFromXml` (`src/plugin/ShapeRegistry.ts`)、`CreateCommand.execute` (`src/command/CreateCommand.ts`)、`SvgParser.parse` (`src/io/SvgParser.ts`) | 内置 `rect`/`circle`/`ellipse`/`line`/`text`/`g`；可选插件 `box` | 禁用 `box` 后 `create box` 报未知类型；读入 `data-kind="box"` 降级为普通 `g` | 缺 `type` 报 `invalid ShapeProvider: missing type`；重复报 `duplicate registration: shapes/<type>`；未注册报 `unknown shape type: <type> (is the plugin loaded?)` |
| `Command` & `CommandDefinition` (`src/command/Command.ts`, `src/plugin/CommandDefinition.ts`) | 注册可执行命令及其 `help` 元数据 | `CommandDispatcher.executeLine` (`src/command/CommandDispatcher.ts`)、`HelpCommand.execute` (`src/command/HelpCommand.ts`) | 内置 19 条 Phase 1 命令；可选插件 `stats`、`dir` | 禁用 `stats`/`dir` 后 `help` 不再列出它们，执行报 `error: unknown command: <name>` | 缺 `name` 报 `invalid CommandDefinition: missing name`；重复报 `duplicate registration: commands/<name>` |
| `TreeDecorator` (`src/plugin/TreeDecorator.ts`) | 在 `tree` 输出每行行尾追加标签 | `SvgDocument.appendDecorators` (`src/model/SvgDocument.ts`)、`TreeCommand.execute` (`src/command/TreeCommand.ts`) | `BoxTypeDecorator` (`(box)`)、`ModifiedStarDecorator` (`*`) | 无标签插件时 `tree` 输出与 Phase 1 逐字节一致 | 缺 `name` 报 `invalid TreeDecorator: missing name`；重复报 `duplicate registration: decorators/<name>` |
| `AttributeHandler` (`src/plugin/AttributeHandler.ts`) | 为特定图形的属性提供领域语义与可撤销编辑 | `AttributeHandlerRegistry.resolve` (`src/plugin/AttributeHandlerRegistry.ts`)、`SetCommand.execute` (`src/command/SetCommand.ts`) | `BoxAttributeHandler` (`box` 的 `fill` 与 `label`) | 无处理器命中时回退到 Phase 1 原有属性白名单 | 缺 `name` 报 `invalid AttributeHandler: missing name`；同优先级冲突报 `conflicting attribute handlers...` |

### 6.2 `dir` 命令与适配器模式

- **Target（目标接口）**：`DirectoryReader`（`plugins/command-dir/DirectoryReader.ts`），定义 `getCurrentDirectory()` 与 `listEntries(dirPath)`。
- **Adapter（适配器）**：`NodeDirectoryAdapter`（`plugins/command-dir/NodeDirectoryAdapter.ts`），封装 `node:fs` 的 `readdirSync` 与 `process.cwd()`，过滤 `.` 与 `..`，保留隐藏文件（`.` 开头），将符号链接等特殊项安全显示为 `[FILE]`（不遍历目标），并将底层异常统一转换为 `cannot read directory: <path>`。
- **Client（调用方）**：`DirCommand`（`plugins/command-dir/DirCommand.ts`），仅依赖 `DirectoryReader` 接口，测试时可无缝替换为内存替身 `MockDirectoryReader`。

### 6.3 两种装配方式与配置文件格式

- **方式 A（代码装配）**：在 [src/cli/assembled.ts](src/cli/assembled.ts) 中直接实例化 `PluginHost` 并调用 `host.activatePlugin(plugin)` 激活内置与可选插件。
- **方式 B（配置装配）**：通过 `node --experimental-strip-types src/cli/index.ts --config plugins.config.json` 启动，由 [PluginLoader](src/loader/PluginLoader.ts) 读取根路径的 `plugins.config.json`：
  ```json
  {
    "plugins": [
      { "module": "./plugins/command-stats/index.ts" },
      { "module": "./plugins/command-dir/index.ts" },
      { "module": "./plugins/shape-box/index.ts", "options": { "fill": "#4a90d9" } },
      { "module": "./plugins/tree-star/index.ts" }
    ]
  }
  ```
- **统一注册与回滚路径**：方式 A 与方式 B 均通过 `PluginHost.activatePlugin()` 的 `StagedPluginContext` 暂存注册；若 `activate` 抛错、`contributes` 清单不匹配或发生重复注册，立即回滚该插件的全部暂存项并输出 `error: ...`，主程序继续启动。

### 6.4 重构前后架构对比（PlantUML）

```plantuml
@startuml
title Phase 1 (Before) vs Phase 2 (After)

package "Phase 1" {
  [CommandDispatcher (switch)] --> [ShapeFactory (switch)]
}

package "Phase 2 Kernel" {
  [CommandDispatcher] --> [CommandRegistry]
  [CreateCommand] --> [ShapeRegistry]
  [SetCommand] --> [AttributeHandlerRegistry]
  [SvgDocument] --> [TreeDecoratorRegistry]
}

package "Host & Loader" {
  [PluginHost] --> [CommandRegistry]
  [PluginHost] --> [ShapeRegistry]
  [PluginHost] --> [AttributeHandlerRegistry]
  [PluginHost] --> [TreeDecoratorRegistry]
  [PluginLoader] --> [PluginHost]
}

package "Plugins" {
  [command-stats] ..|> [CommandDefinition]
  [command-dir] ..|> [CommandDefinition]
  [shape-box] ..|> [ShapeProvider]
  [shape-box] ..|> [AttributeHandler]
  [shape-box] ..|> [TreeDecorator]
  [tree-star] ..|> [TreeDecorator]
}
@enduml
```

### 6.5 架构决策记录（ADR）

#### ADR-001：属性扩展点契约、冲突裁决与事务回滚
- **决策**：`AttributeHandler.apply(shape, attr, value, ctx)` 返回 `AttributeUndoableEdit`（包含 `undo()`、`redo()` 与可选回显文案）；`AttributeHandlerRegistry.resolve` 按 `priority` 降序选择处理器，若最高优先级存在多个同优先级处理器则直接抛出 `conflicting attribute handlers` 错误，禁止静默覆盖。
- **事务保证**：`SetCommand` 在 `apply` 抛错时不入 `CommandHistory` 栈且不回退到默认白名单，保证失败命令原子性；一次 `set` 对应一个 `UndoableCommand` 单元，实现整体撤销与重做。

#### ADR-002：`box` 复合图形子部件派生、不变量保护与读回降级
- **决策**：`BoxShape` 继承 `GroupShape` 并覆写 `isComposite() => true` 与 `assertChildRemovable()`，拒绝 `ungroup` 及直接 `delete`/`addto` 移走 `<id>-rect` 或 `<id>-label`。创建前由 `SvgDocument.addShape` 统一检查整棵子树 `id` 唯一性，冲突则整条命令失败。
- **读回策略**：序列化输出 `<g id="..." data-kind="box">`。未安装 `box` 插件时，`ShapeRegistry` 自动回退到 `g` 提供者降级为普通容器；已安装 `box` 插件但读入缺少必要子部件或类型错误的 `<g data-kind="box">` 时，直接拒绝本次 `read` 并保留原文档，避免构造残缺对象。

#### ADR-003：`modified-star` 的 Dirty 语义与多标签拼接顺序
- **决策**：采用“**内容与上次保存点不一致**”语义。`ModifiedStarDecorator` 在实例字段中保存 `savedDocumentXml` 与 `savedShapeXmlMap`（不使用模块级变量），监听 `document-init` / `document-read` / `document-saved` 事件更新基线。若执行 `undo` 回到保存点状态，`*` 自动消失；祖先容器在子孙修改时因自身序列化 XML 变化亦同步标 `*`。多个 `TreeDecorator` 按插件注册顺序以单个空格拼接于行尾（例如 `g#n1 (box) *`）。

#### ADR-004：`contributes` 清单校验时机与失败回滚
- **决策**：`PluginLoader` 在读取目标模块相邻 `package.json` 的 `contributes` 后，先在 `StagedPluginContext` 中执行 `plugin.activate(staged)` 收集所有待注册项，再比对声明类别与实际注册集合；若不一致、激活抛错或与已注册项重名，立即撤销该插件全部暂存注册并输出约定 `error:` 信息，保留已成功加载的插件继续启动。

### 6.6 代码度量与验证

- 代码行数、文件拆分与圈复杂度对比报告由 [scripts/metrics.ts](scripts/metrics.ts) 自动生成，详见 [docs/metrics/report.md](docs/metrics/report.md)。
- 全部 17 个 CLI 测试用例（[test/model.test.ts](test/model.test.ts)、[test/io.test.ts](test/io.test.ts)、[test/commands.test.ts](test/commands.test.ts)、[test/plugins.test.ts](test/plugins.test.ts)、[test/loader.test.ts](test/loader.test.ts)）与 3 个 VSCode 解析器测试用例均通过，且方式 A 与方式 B 双装配输出已验证逐字节一致。

### 6.7 与 AI 协作时的检查与修正

在 Phase 2 重构与插件开发过程中，针对 AI 生成方案进行了以下关键检查与修正：

1. **隔离 `PluginLoader` 与统一回滚路径**：检查早期加载器设计时发现，若直接在 `plugin.activate(context)` 中写入全局注册表，一旦 `contributes` 清单校验失败或中途发生重名注册，会留下部分已注册项。因此修正为在 `PluginHost.activatePlugin` 中引入 `StagedPluginContext` 暂存注册，校验通过后再原子提交，失败则全量回滚；同时在 `PluginLoader` 中区分“模块路径解析失败（`plugin not found`）”与“模块存在但求值抛错（`plugin failed to activate`）”，避免错误归类。
2. **修正 `box` 不变量保护与 `AttributeHandler` 失败行为**：最初 `BoxShape` 仅通过 `ungroup` 拒绝拆组，但普通 `delete` 或 `addto` 仍可能移走内部 `<id>-rect` 或 `<id>-label`。检查后在 `Shape` 基类补充 `isComposite()` 与 `assertChildRemovable()` 契约，由 `BoxShape` 覆写拦截；同时确保 `SetCommand` 在处理器抛错时直接中止并保持 `CommandHistory` 不变，不回退到默认属性白名单。
3. **检查 `modified-star` 状态封装**：确认 `ModifiedStarDecorator` 将 `savedDocumentXml` 与 `savedShapeXmlMap` 严格封装在实例字段而非模块级变量中，保证多实例与独立测试互不干扰，且 `undo` 回到保存点时 `*` 自动消失。
4. **评估并修正 VSCode 大纲解析方案**：最初考虑直接复用 Phase 1 的 `SvgParser`，但检查发现其遇到未闭合标签会抛异常且不记录源码字符偏移，无法满足编辑器实时输入容错与源码定位需求；最终改写为无状态偏移扫描器 `SvgOutlineParser`，在不完整 XML 时安全返回空数组。
