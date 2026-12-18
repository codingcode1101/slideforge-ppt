import type { AudienceType, DeckLanguage, OutlineItem, Slide } from "../types/deck";

const AUDIENCE_LABELS: Record<AudienceType, string> = {
  "tech-talk": "技术分享 / 架构评审（强调清晰原理、工程取舍与可落地性）",
  "business-pitch": "商业汇报 / 方案路演（强调痛点、价值主张、指标与行动计划）",
  "academic-defense": "学术答辩 / 研究报告（强调研究背景、方法创新、实验结果与结论）",
  "product-launch": "产品发布 / 功能宣讲（强调用户场景、核心亮点、体验对比与路线图）",
};

export function buildOutlinePrompt(params: {
  topic: string;
  sourceNotes: string;
  audience: AudienceType;
  slideCount: number;
  language: DeckLanguage;
}): { systemPrompt: string; userMessage: string } {
  const langRule =
    params.language === "zh-CN"
      ? "所有输出内容必须使用自然、精炼的简体中文。"
      : "All output content must be written in clear, concise English.";

  const systemPrompt = [
    "You are a senior presentation designer and technical strategist.",
    "Return ONLY valid JSON without markdown code fences or extra commentary.",
    langRule,
    'Valid layouts: "cover", "agenda", "bullets", "two-column", "metrics", "timeline", "image-text", "closing".',
    "Design rules:",
    "- Page 1 must use layout \"cover\".",
    "- Last page should use layout \"closing\".",
    "- Vary layouts across middle pages so consecutive slides do not feel repetitive.",
    "- Keep each summary concise (1 sentence, <= 45 chars).",
  ].join("\n");

  const userMessage = [
    `主题：${params.topic}`,
    `目标受众：${AUDIENCE_LABELS[params.audience]}`,
    `目标页数：严格输出 ${params.slideCount} 页`,
    params.sourceNotes.trim()
      ? `参考资料/要点：\n${params.sourceNotes.trim().slice(0, 3500)}`
      : "",
    "",
    "请严格按如下 JSON 结构返回：",
    `{
  "title": "演示文稿总标题",
  "outline": [
    { "title": "页面标题", "layout": "cover", "summary": "本页核心表达的一句话概述" }
  ]
}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { systemPrompt, userMessage };
}

export function buildDeckPrompt(params: {
  title: string;
  topic: string;
  sourceNotes: string;
  audience: AudienceType;
  language: DeckLanguage;
  outline: OutlineItem[];
}): { systemPrompt: string; userMessage: string } {
  const langRule =
    params.language === "zh-CN"
      ? "所有幻灯片正文、标题、备注必须使用简洁专业的简体中文。"
      : "All slide titles, content, and speaker notes must be in concise, executive English.";

  const systemPrompt = [
    "You are an expert presentation writer creating slide-ready JSON content.",
    "Return ONLY valid JSON without markdown fences or prose.",
    langRule,
    "Keep text crisp and scannable for 16:9 slides (no walls of text).",
    "Each slide object supports fields depending on its layout:",
    '- "cover": { layout, title, subtitle, eyebrow, author, notes }',
    '- "agenda": { layout, title, subtitle, bullets: [{ heading, detail }], notes }',
    '- "bullets": { layout, title, subtitle, bullets: [{ heading, detail }] (3-4 items), notes }',
    '- "two-column": { layout, title, subtitle, leftTitle, leftBullets: [string], rightTitle, rightBullets: [string], notes }',
    '- "metrics": { layout, title, subtitle, metrics: [{ value, label, caption }] (3 items), notes }',
    '- "timeline": { layout, title, subtitle, steps: [{ phase, title, detail }] (3-4 items), notes }',
    '- "image-text": { layout, title, subtitle, bullets: [{ heading, detail }] (3 items), imagePrompt: "English prompt for clean editorial illustration", notes }',
    '- "closing": { layout, title, subtitle, quote, author, notes }',
    "Speaker notes should be 1-2 natural spoken sentences per slide.",
  ].join("\n");

  const outlineLines = params.outline
    .map((item, idx) => `${idx + 1}. [${item.layout}] ${item.title} — ${item.summary}`)
    .join("\n");

  const userMessage = [
    `文稿标题：${params.title || params.topic}`,
    `主题背景：${params.topic}`,
    `目标受众：${AUDIENCE_LABELS[params.audience]}`,
    params.sourceNotes.trim()
      ? `补充资料：\n${params.sourceNotes.trim().slice(0, 3500)}`
      : "",
    "",
    "请严格按照以下大纲顺序与指定版式生成完整幻灯片内容：",
    outlineLines,
    "",
    '返回格式：{ "title": "...", "slides": [ ... ] }',
  ]
    .filter(Boolean)
    .join("\n");

  return { systemPrompt, userMessage };
}

export function buildRefineSlidePrompt(params: {
  deckTitle: string;
  slide: Slide;
  instruction: string;
  language: DeckLanguage;
}): { systemPrompt: string; userMessage: string } {
  const langRule =
    params.language === "zh-CN"
      ? "输出简体中文内容。"
      : "Write content in English.";

  const systemPrompt = [
    "You are refining a single presentation slide.",
    "Return ONLY one valid JSON object matching the slide schema (no markdown fences).",
    "Preserve the slide id and layout unless the user explicitly asks to change layout.",
    langRule,
  ].join("\n");

  // Strip potentially large imageUrl data before sending to LLM to save tokens
  const compactSlide = {
    ...params.slide,
    imageUrl: undefined,
  };

  const userMessage = [
    `文稿主题：${params.deckTitle}`,
    `修改要求：${params.instruction}`,
    `当前页面 JSON：\n${JSON.stringify(compactSlide)}`,
    "",
    "请直接输出优化后的单页 JSON 对象。",
  ].join("\n");

  return { systemPrompt, userMessage };
}
