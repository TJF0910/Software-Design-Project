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
