export type SlideLayout =
  | "cover"
  | "agenda"
  | "bullets"
  | "two-column"
  | "metrics"
  | "timeline"
  | "image-text"
  | "closing";

export type ThemeId =
  | "swiss-editorial"
  | "executive-slate"
  | "obsidian-tech"
  | "botanical-studio"
  | "academic-ink";

export type AudienceType =
  | "tech-talk"
  | "business-pitch"
  | "academic-defense"
  | "product-launch";

export type DeckLanguage = "zh-CN" | "en-US";

export interface BulletItem {
  heading: string;
  detail: string;
}

export interface MetricItem {
  value: string;
  label: string;
  caption: string;
}

export interface TimelineStep {
  phase: string;
  title: string;
  detail: string;
}

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  bullets?: BulletItem[];
  leftTitle?: string;
  leftBullets?: string[];
  rightTitle?: string;
  rightBullets?: string[];
  metrics?: MetricItem[];
  steps?: TimelineStep[];
  imagePrompt?: string;
  imageUrl?: string;
  quote?: string;
  author?: string;
  notes?: string;
}

export interface OutlineItem {
  id: string;
  title: string;
  layout: SlideLayout;
  summary: string;
}

export interface Deck {
  id: string;
  title: string;
  topic: string;
  audience: AudienceType;
  language: DeckLanguage;
  themeId: ThemeId;
  slides: Slide[];
  updatedAt: number;
  createdAt: number;
  shareUrl?: string;
  sharePubId?: string;
}

export interface DeckSummary {
  id: string;
  title: string;
  slideCount: number;
  themeId: ThemeId;
  updatedAt: number;
  shareUrl?: string;
}

export interface LlmModelOption {
  id: string;
  label: string;
  provider?: string;
  costMultiplier: number;
  supportsVision?: boolean;
  maxOutputTokens?: number;
  recommended?: boolean;
}

export interface GenerationConfig {
  topic: string;
  sourceNotes: string;
  audience: AudienceType;
  slideCount: number;
  language: DeckLanguage;
  themeId: ThemeId;
  modelId: string;
}
