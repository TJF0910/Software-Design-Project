# SVG 编辑器（CLI）与 VSCode 扩展

基于 TypeScript 与面向对象设计的模块化 SVG 编辑器，包含 **Phase 1（OOP + Composite + Command）** 与 **Phase 2（VSCode 扩展 + 四大扩展点插件式重构）**。

## 目录结构

- `src/model/`：核心领域模型（`SvgDocument`、`Shape`、`GroupShape` 及内置基础图形）
- `src/io/`：SVG XML 解析（`SvgParser`）与序列化（`SvgSerializer`）
- `src/command/`：Command 模式命令体系与 `CommandHistory` 撤销/重做管理
- `src/plugin/`：四个核心扩展点接口与注册表（`ShapeProvider`、`CommandDefinition`、`TreeDecorator`、`AttributeHandler`）
- `src/host/` & `src/loader/`：插件宿主（`PluginHost`）与配置动态加载器（`PluginLoader`）
- `src/builtin/`：Phase 1 内置图形与内置命令装配插件
- `src/cli/`：CLI REPL 交互入口（`index.ts` 支持 `--config`，`assembled.ts` 为代码装配入口）
- `plugins/`：可选扩展插件（`command-stats`、`command-dir`、`shape-box`、`tree-star`）
- `vscode-svg-extension/`：VSCode 扩展（Explorer `.svg` 文件 `[]` 标记与原生 Outline 大纲定位）
- `doc/README.md`：完整架构方案、扩展点清单、ADR 决策记录与过程文档
- `docs/metrics/report.md`：Phase 1 (`final`) vs Phase 2 代码度量报告

## 快速运行

```bash
# 运行 CLI（仅内置 Phase 1 能力）
npm run cli

# 运行 CLI（方式 A：代码装配全部插件）
npm run cli:assembled

# 运行 CLI（方式 B：通过 plugins.config.json 配置装配）
node --experimental-strip-types src/cli/index.ts --config plugins.config.json

# 运行全部测试
npm test

# 生成代码度量报告
npm run metrics
```

详细设计与架构说明请参阅 [doc/README.md](doc/README.md)。
