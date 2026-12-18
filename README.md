# SlideForge — AI PPT Studio for Anna

SlideForge 是一款基于 **Anna 平台（Schema v4 Pure UI App + Host API）** 构建的 AI 演示文稿工作台。用户可以通过「结构化大纲规划 → 流式逐页生成 → 所见即所得编辑与单页 AI 精修 → 原生 `.pptx` 导出 / 全屏演示 / 一键公网分享」的完整工作流快速产出专业演示文稿。

## 产品与架构设计亮点

1. **纯 App UI + Host API 架构（零冷启动、开箱即用）**
   - 直接采用 Anna `schema: 4` 静态 SPA 架构，不依赖本地后台进程插件（`required_executas: []`），评委与终端用户安装即用。
   - 深度集成 Anna Host API：`llm.catalog`、`llm.stream` / `llm.complete`、`image.generate`、`storage.*`、`files.*`、`share.publish`、`window.set_title` 与 `onThemeChange`。
2. **额度感知与低消耗 AI 工作流（Cost-Aware Design）**
   - 启动时通过免费的 `anna.llm.catalog()` 动态拉取可用模型与 CU 消耗倍率，**默认按低倍率优先排序并选中高性价比模型**。
   - 拆分为 **轻量大纲规划** + **流式逐页正文生成** + **单页局部 AI 精修**（仅发送当前页精简上下文，不整份重生成），配图采用按需单页触发，最大化节省用户的 Compute Units。
   - 本地开发与自动化测试全程使用 `anna-app dev --llm mock` 与 Vitest（0 CU 消耗）。
3. **8 种结构化版式 × 5 套同源视觉主题**
   - 支持 `cover`、`agenda`、`bullets`、`two-column`、`metrics`、`timeline`、`image-text`、`closing` 8 种专业版式，内置 5 套商业级主题（Swiss Editorial / Executive Slate / Obsidian Tech / Botanical Studio / Academic Ink）。
   - 同一套主题与数据结构同步驱动 **16:9 画布渲染**、**全屏演示模式**、**原生 `.pptx` 导出（PptxGenJS）** 与 **独立 HTML5 公网分享页**。
4. **流式容错与工程健壮性**
   - 内置流式增量 Slide 解析器（`extractPartialSlidesFromStream`），支持边接收 Token 边逐页渲染。
   - 针对 Markdown 代码块包裹、`<think>` 标签、尾逗号与字段缺失做自动容错修复与归一化，并对 `quota_exceeded` / 限流 / 超时做明确中文提示。

## 本地开发与验证

```bash
# 1. 安装依赖
npm install

# 2. 运行单元测试（解析容错、HTML 分享生成、真实 PPTX 二进制生成校验）
npm test

# 3. 构建静态 SPA 到 bundle/ 目录
npm run build

# 4. 使用 Anna CLI 严格校验 manifest 与 Host API 调用
npm run validate

# 5. 启动本地 Anna Harness（Mock LLM，0 额度消耗）
npm run dev:anna
```

## 目录结构

```text
slideforge-ppt/
├── manifest.json             # Anna App Schema v4 清单（纯 UI + share 能力声明）
├── app.json                  # App Store 商店元数据
├── bundle/                   # Vite 构建输出的静态 SPA 产物（上传至 Anna 平台）
├── src/
│   ├── types/deck.ts         # Deck / Slide / Outline / Model 类型定义
│   ├── lib/
│   │   ├── annaClient.ts     # Anna Host SDK 封装与独立预览降级
│   │   ├── themes.ts         # 5 套同源视觉主题与 8 种版式元数据
│   │   ├── prompts.ts        # 大纲、流式正文、单页精修 Prompt 构造
│   │   ├── parser.ts         # JSON 容错解析、流式增量解析与归一化
│   │   ├── pptxExporter.ts   # PptxGenJS 原生 .pptx 导出器
│   │   ├── shareHtmlBuilder.ts # 独立 HTML5 在线演示页生成器
│   │   └── parser.test.ts    # Vitest 单元测试
│   └── components/           # TopBar, PlanView, StudioView, SlideRenderer, Modals
└── vite.config.ts
```
