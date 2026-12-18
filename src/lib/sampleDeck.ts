import type { Deck } from "../types/deck";

export function createSampleDeck(): Deck {
  const now = Date.now();
  return {
    id: "deck_sample_agent",
    title: "AI Agent 工程化落地实践",
    topic: "企业级 AI Agent 从原型到生产系统的关键架构设计",
    audience: "tech-talk",
    language: "zh-CN",
    themeId: "swiss-editorial",
    createdAt: now,
    updatedAt: now,
    slides: [
      {
        id: "s_cover",
        layout: "cover",
        eyebrow: "TECHNICAL ARCHITECTURE REVIEW",
        title: "AI Agent 工程化落地实践",
        subtitle: "从单轮 Prompt 原型到可控、可评测、低成本的生产系统",
        author: "SlideForge 示例演示 · 2026",
        notes: "开场说明本次分享聚焦于工程落地，而不只是模型能力演示。",
      },
      {
        id: "s_agenda",
        layout: "agenda",
        title: "本次分享议程",
        subtitle: "四个核心环节，覆盖架构设计、容错控制与成本优化",
        bullets: [
          { heading: "痛点剖析", detail: "为什么 80% 的 Agent Demo 难以直接上线" },
          { heading: "架构对比", detail: "自由循环 vs 结构化工作流编排的工程取舍" },
          { heading: "生产指标", detail: "延迟、成功率与 Token 成本的量化基线" },
          { heading: "演进路线", detail: "四周完成 MVP 到稳定生产的渐进式方案" },
        ],
        notes: "简要带过整体结构，让听众知道重点在工程可控性与成本。",
      },
      {
        id: "s_bullets",
        layout: "bullets",
        title: "生产级 Agent 的核心设计原则",
        subtitle: "用确定性工程边界包裹不确定性模型推理",
        bullets: [
          {
            heading: "结构化输出与 Schema 校验",
            detail: "强制约束工具入参与中间状态为严格 JSON，解析失败时自动触发局部修正而非整链路重试。",
          },
          {
            heading: "分层模型路由",
            detail: "规划与复杂推理使用高能力模型，摘要、格式化与单步改写路由至低倍率模型，整体降本 60%+。",
          },
          {
            heading: "可观测性与回放测试",
            detail: "记录每次工具调用与 Token 消耗，基于录制夹具做离线回归，避免提示词改动引入退化。",
          },
        ],
        notes: "强调确定性边界和分层模型路由，这是控制线上成本最有效的手段。",
      },
      {
        id: "s_two_col",
        layout: "two-column",
        title: "原型验证与生产架构的关键差异",
        subtitle: "决定系统可靠性的往往不是模型本身，而是外围工程约束",
        leftTitle: "原型阶段（Demo）",
        leftBullets: [
          "单一大提示词包揽全部任务，难以定位错误环节",
          "全量重生成，局部修改也要消耗整轮上下文 Token",
          "缺少超时、限流与熔断策略，长尾请求易拖垮体验",
          "无自动化评测集，靠人工肉眼抽查效果",
        ],
        rightTitle: "生产架构（Production）",
        rightBullets: [
          "拆分为大纲规划 + 流式生成 + 局部精修多阶段管线",
          "支持单节点增量改写与流式渲染，首字延迟显著降低",
          "内置配额感知、指数退避重试与优雅降级策略",
          "构建结构化断言与端到端回归测试体系",
        ],
        notes: "对照左右两栏，重点说明拆分阶段如何同时提升体验与降低费用。",
      },
      {
        id: "s_metrics",
        layout: "metrics",
        title: "架构升级后的核心量化收益",
        subtitle: "基于真实业务链路压测与灰度发布数据",
        metrics: [
          {
            value: "-64%",
            label: "单次任务额度消耗",
            caption: "通过低倍率模型路由与单页局部精修实现",
          },
          {
            value: "98.6%",
            label: "结构化输出有效率",
            caption: "Schema 校验 + 容错解析消除格式崩溃",
          },
          {
            value: "1.4s",
            label: "首内容可见延迟",
            caption: "流式增量解析实现边生成边渲染",
          },
        ],
        notes: "用三个具体指标直观展示工程优化带来的成本、稳定性与体验改善。",
      },
      {
        id: "s_timeline",
        layout: "timeline",
        title: "四周渐进式落地路线图",
        subtitle: "小步快跑、每阶段交付可验证的里程碑",
        steps: [
          {
            phase: "Week 1",
            title: "契约与协议定义",
            detail: "锁定 JSON Schema、错误码与核心状态机",
          },
          {
            phase: "Week 2",
            title: "离线 Mock 闭环",
            detail: "不消耗真实额度完成 UI 交互与导出链路验证",
          },
          {
            phase: "Week 3",
            title: "真实模型联调",
            detail: "接入流式接口、配额监控与异常恢复测试",
          },
          {
            phase: "Week 4",
            title: "灰度发布与复盘",
            detail: "收集真实用户反馈并迭代提示词与版式",
          },
        ],
        notes: "强调先离线 Mock 跑通再真实联调的工程纪律。",
      },
      {
        id: "s_image_text",
        layout: "image-text",
        title: "按需多模态增强体验",
        subtitle: "仅在需要视觉表达的页面触发图像生成，兼顾美感与预算",
        bullets: [
          {
            heading: "语义配图提示词",
            detail: "在生成正文时同步产出简洁英文配图描述，无需额外调用文本模型。",
          },
          {
            heading: "按需触发不浪费",
            detail: "点击右侧“AI 生成配图”即可调用平台生图接口，也支持直接上传本地图片。",
          },
          {
            heading: "全链路原生同步",
            detail: "配图自动同步至全屏演示、公网分享链接以及导出的原生 .pptx 文件。",
          },
        ],
        imagePrompt:
          "Minimalist editorial isometric architectural illustration of modular AI workflow blocks, clean studio lighting, Swiss graphic design style",
        notes: "展示图文混排页的能力，可以现场点击生成配图或上传自定义图片。",
      },
      {
        id: "s_closing",
        layout: "closing",
        title: "让每一次表达更清晰高效",
        subtitle: "SlideForge · 基于 Anna 平台构建的 AI 演示文稿工作台",
        quote: "好的工具把复杂留给工程，把专注还给表达。",
        author: "欢迎切换左侧「规划大纲」开始创作你的第一份 PPT",
        notes: "结束致谢，邀请听众提问或直接体验在线生成。",
      },
    ],
  };
}
