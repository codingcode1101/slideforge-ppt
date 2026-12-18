import type { SlideLayout, ThemeId } from "../types/deck";

export interface SlideTheme {
  id: ThemeId;
  name: string;
  nameZh: string;
  tagline: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  border: string;
  isDark: boolean;
  /** PptxGenJS safe font family */
  pptxFont: string;
  /** CSS font family */
  cssFont: string;
}

export const SLIDE_THEMES: Record<ThemeId, SlideTheme> = {
  "swiss-editorial": {
    id: "swiss-editorial",
    name: "Swiss Editorial",
    nameZh: "瑞士画册",
    tagline: "极简白底 · 炭黑排版 · 朱红强调",
    bg: "#FFFFFF",
    surface: "#F6F7F9",
    surfaceAlt: "#ECEFF3",
    text: "#111318",
    textMuted: "#5A6270",
    accent: "#D9381E",
    accentSoft: "#FDF0ED",
    accentText: "#FFFFFF",
    border: "#E2E5EB",
    isDark: false,
    pptxFont: "Microsoft YaHei",
    cssFont: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  "executive-slate": {
    id: "executive-slate",
    name: "Executive Slate",
    nameZh: "商业深蓝",
    tagline: "云灰纸感 · 深海蓝主色 · 琥珀金点缀",
    bg: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceAlt: "#EEF3F8",
    text: "#0F2942",
    textMuted: "#4D647A",
    accent: "#C6862B",
    accentSoft: "#FBF4E8",
    accentText: "#FFFFFF",
    border: "#D8E2EC",
    isDark: false,
    pptxFont: "Microsoft YaHei",
    cssFont: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  "obsidian-tech": {
    id: "obsidian-tech",
    name: "Obsidian Tech",
    nameZh: "极客暗夜",
    tagline: "深墨画布 · 亮白正文 · 冰蓝高光",
    bg: "#10141D",
    surface: "#181E2B",
    surfaceAlt: "#20283A",
    text: "#F3F6FB",
    textMuted: "#9BA7BE",
    accent: "#38BDF8",
    accentSoft: "#162A3A",
    accentText: "#0B1220",
    border: "#283247",
    isDark: true,
    pptxFont: "Microsoft YaHei",
    cssFont: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  "botanical-studio": {
    id: "botanical-studio",
    name: "Botanical Studio",
    nameZh: "自然森系",
    tagline: "柔米纸底 · 深苔绿主色 · 暖铜点缀",
    bg: "#F7F6F1",
    surface: "#FFFFFF",
    surfaceAlt: "#ECECE3",
    text: "#183329",
    textMuted: "#546B61",
    accent: "#B46535",
    accentSoft: "#F7ECE4",
    accentText: "#FFFFFF",
    border: "#DDDCD2",
    isDark: false,
    pptxFont: "Microsoft YaHei",
    cssFont: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  "academic-ink": {
    id: "academic-ink",
    name: "Academic Ink",
    nameZh: "学术靛青",
    tagline: "严谨纯白 · 靛青标题 · 清晰层级",
    bg: "#FFFFFF",
    surface: "#F4F7FA",
    surfaceAlt: "#E8EFF6",
    text: "#1B3352",
    textMuted: "#556982",
    accent: "#2563EB",
    accentSoft: "#EBF2FF",
    accentText: "#FFFFFF",
    border: "#D9E3EE",
    isDark: false,
    pptxFont: "Microsoft YaHei",
    cssFont: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
};

export const THEME_LIST: SlideTheme[] = Object.values(SLIDE_THEMES);

export const LAYOUT_META: Record<
  SlideLayout,
  { label: string; shortLabel: string; description: string }
> = {
  cover: {
    label: "封面页",
    shortLabel: "封面",
    description: "大标题、副标题与演讲元信息",
  },
  agenda: {
    label: "目录议程",
    shortLabel: "目录",
    description: "清晰的章节结构与编号列表",
  },
  bullets: {
    label: "核心要点",
    shortLabel: "要点",
    description: "3–5 条带标题与展开说明的论点",
  },
  "two-column": {
    label: "双栏对比",
    shortLabel: "双栏",
    description: "左右对照，适合方案对比或现状与目标",
  },
  metrics: {
    label: "关键指标",
    shortLabel: "数据",
    description: "2–4 张醒目数据指标卡与解读",
  },
  timeline: {
    label: "流程时间线",
    shortLabel: "时间线",
    description: "3–5 个有序阶段节点或实施路线",
  },
  "image-text": {
    label: "图文混排",
    shortLabel: "图文",
    description: "左侧论点 + 右侧 AI 配图或本地图片",
  },
  closing: {
    label: "总结致谢",
    shortLabel: "结尾",
    description: "收尾金句、行动号召与致谢信息",
  },
};

export const LAYOUT_OPTIONS: SlideLayout[] = [
  "cover",
  "agenda",
  "bullets",
  "two-column",
  "metrics",
  "timeline",
  "image-text",
  "closing",
];
