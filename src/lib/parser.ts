import type {
  BulletItem,
  MetricItem,
  OutlineItem,
  Slide,
  SlideLayout,
  TimelineStep,
} from "../types/deck";

const VALID_LAYOUTS = new Set<SlideLayout>([
  "cover",
  "agenda",
  "bullets",
  "two-column",
  "metrics",
  "timeline",
  "image-text",
  "closing",
]);

export function makeId(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeLayout(input: unknown, fallback: SlideLayout = "bullets"): SlideLayout {
  if (typeof input === "string") {
    const normalized = input.trim().toLowerCase().replace(/_/g, "-") as SlideLayout;
    if (VALID_LAYOUTS.has(normalized)) return normalized;
  }
  return fallback;
}

/**
 * Extract JSON from LLM output that may include markdown fences, thinking tags,
 * or leading/trailing prose.
 */
export function extractJsonString(raw: string): string {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  // Try fenced JSON block first
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  // Locate first { or [ and match its corresponding closing bracket
  const firstObj = cleaned.indexOf("{");
  const firstArr = cleaned.indexOf("[");
  let start = -1;
  let openChar = "{";
  let closeChar = "}";

  if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
    start = firstObj;
  } else if (firstArr !== -1) {
    start = firstArr;
    openChar = "[";
    closeChar = "]";
  }

  if (start === -1) return cleaned;

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return cleaned.slice(start, i + 1);
      }
    }
  }

  return cleaned.slice(start);
}

export function parseJsonSafely<T = unknown>(raw: string): T {
  const jsonText = extractJsonString(raw);
  try {
    return JSON.parse(jsonText) as T;
  } catch {
    // Attempt light repair for trailing commas before ] or }
    const repaired = jsonText
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/[\u0000-\u0019]+/g, " ");
    return JSON.parse(repaired) as T;
  }
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return fallback;
}

function normalizeBullets(raw: unknown): BulletItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): BulletItem | null => {
      if (typeof item === "string" && item.trim()) {
        const parts = item.split(/[：:]/);
        if (parts.length >= 2) {
          return {
            heading: parts[0].trim(),
            detail: parts.slice(1).join("：").trim(),
          };
        }
        return { heading: item.trim(), detail: "" };
      }
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const heading = asString(obj.heading ?? obj.title ?? obj.point ?? obj.label);
        const detail = asString(obj.detail ?? obj.description ?? obj.text ?? obj.body);
        if (heading || detail) {
          return { heading: heading || detail, detail: heading ? detail : "" };
        }
      }
      return null;
    })
    .filter((v): v is BulletItem => v !== null)
    .slice(0, 6);
}

function normalizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const h = asString(obj.heading ?? obj.title);
        const d = asString(obj.detail ?? obj.text);
        return [h, d].filter(Boolean).join("：");
      }
      return "";
    })
    .filter(Boolean)
    .slice(0, 6);
}

function normalizeMetrics(raw: unknown): MetricItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): MetricItem | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const value = asString(obj.value ?? obj.metric ?? obj.number);
      const label = asString(obj.label ?? obj.title ?? obj.name);
      const caption = asString(obj.caption ?? obj.detail ?? obj.description);
      if (!value && !label) return null;
      return {
        value: value || "—",
        label: label || "核心指标",
        caption,
      };
    })
    .filter((v): v is MetricItem => v !== null)
    .slice(0, 4);
}

function normalizeSteps(raw: unknown): TimelineStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): TimelineStep | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const phase = asString(obj.phase ?? obj.step ?? obj.time, `阶段 ${idx + 1}`);
      const title = asString(obj.title ?? obj.heading ?? obj.name);
      const detail = asString(obj.detail ?? obj.description ?? obj.text);
      if (!title && !detail) return null;
      return {
        phase,
        title: title || phase,
        detail,
      };
    })
    .filter((v): v is TimelineStep => v !== null)
    .slice(0, 5);
}

export function normalizeSlide(raw: unknown, index = 0, existingId?: string): Slide {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const defaultLayout: SlideLayout = index === 0 ? "cover" : "bullets";
  const layout = normalizeLayout(obj.layout, defaultLayout);
  const title = asString(obj.title, `第 ${index + 1} 页`);
  const subtitle = asString(obj.subtitle) || undefined;
  const eyebrow = asString(obj.eyebrow) || undefined;
  const notes = asString(obj.notes ?? obj.speakerNotes ?? obj.speaker_notes) || undefined;
  const imagePrompt = asString(obj.imagePrompt ?? obj.image_prompt) || undefined;
  const imageUrl = asString(obj.imageUrl ?? obj.image_url) || undefined;
  const quote = asString(obj.quote) || undefined;
  const author = asString(obj.author) || undefined;

  const bullets = normalizeBullets(obj.bullets ?? obj.items ?? obj.points);
  const leftTitle = asString(obj.leftTitle ?? obj.left_title) || undefined;
  const leftBullets = normalizeStringList(obj.leftBullets ?? obj.left_bullets);
  const rightTitle = asString(obj.rightTitle ?? obj.right_title) || undefined;
  const rightBullets = normalizeStringList(obj.rightBullets ?? obj.right_bullets);
  const metrics = normalizeMetrics(obj.metrics);
  const steps = normalizeSteps(obj.steps ?? obj.timeline);

  const slide: Slide = {
    id: existingId || asString(obj.id) || makeId("slide"),
    layout,
    title,
    subtitle,
    eyebrow,
    notes,
    imagePrompt,
    imageUrl,
    quote,
    author,
  };

  if (bullets.length > 0) slide.bullets = bullets;
  if (leftTitle) slide.leftTitle = leftTitle;
  if (leftBullets.length > 0) slide.leftBullets = leftBullets;
  if (rightTitle) slide.rightTitle = rightTitle;
  if (rightBullets.length > 0) slide.rightBullets = rightBullets;
  if (metrics.length > 0) slide.metrics = metrics;
  if (steps.length > 0) slide.steps = steps;

  return ensureSlideContent(slide);
}

/**
 * Ensure each layout has sensible fallback structures when switching layouts
 * or receiving partial LLM fields.
 */
export function ensureSlideContent(slide: Slide): Slide {
  const next = { ...slide };
  switch (next.layout) {
    case "agenda":
    case "bullets":
    case "image-text":
      if (!next.bullets || next.bullets.length === 0) {
        next.bullets = [
          { heading: "核心观点一", detail: "补充具体事实、数据或论据说明。" },
          { heading: "核心观点二", detail: "说明执行路径或关键收益。" },
          { heading: "核心观点三", detail: "总结下一步行动与预期影响。" },
        ];
      }
      break;
    case "two-column":
      if (!next.leftTitle) next.leftTitle = "方案 A / 现状";
      if (!next.rightTitle) next.rightTitle = "方案 B / 目标";
      if (!next.leftBullets || next.leftBullets.length === 0) {
        next.leftBullets = ["现有痛点或约束条件", "主要成本与瓶颈"];
      }
      if (!next.rightBullets || next.rightBullets.length === 0) {
        next.rightBullets = ["升级后的关键优势", "可量化的预期提升"];
      }
      break;
    case "metrics":
      if (!next.metrics || next.metrics.length === 0) {
        next.metrics = [
          { value: "3.2x", label: "效率提升", caption: "端到端交付周期明显缩短" },
          { value: "99.5%", label: "系统可用性", caption: "核心链路稳定运行" },
          { value: "-42%", label: "单位成本", caption: "通过架构优化持续降本" },
        ];
      }
      break;
    case "timeline":
      if (!next.steps || next.steps.length === 0) {
        next.steps = [
          { phase: "阶段 1", title: "需求定义", detail: "明确核心目标与边界" },
          { phase: "阶段 2", title: "原型验证", detail: "快速跑通核心闭环" },
          { phase: "阶段 3", title: "规模落地", detail: "上线监控与持续迭代" },
        ];
      }
      break;
    case "closing":
      if (!next.quote && !next.subtitle) {
        next.quote = "感谢聆听，欢迎交流与提问";
      }
      break;
    case "cover":
      if (!next.subtitle) {
        next.subtitle = "AI 辅助生成的结构化演示文稿";
      }
      break;
  }
  return next;
}

export function normalizeOutline(raw: unknown): { title?: string; items: OutlineItem[] } {
  let title: string | undefined;
  let arr: unknown[] = [];

  if (Array.isArray(raw)) {
    arr = raw;
  } else if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    title = asString(obj.title ?? obj.deckTitle) || undefined;
    if (Array.isArray(obj.outline)) arr = obj.outline;
    else if (Array.isArray(obj.slides)) arr = obj.slides;
    else if (Array.isArray(obj.items)) arr = obj.items;
  }

  const items = arr
    .map((entry, idx): OutlineItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const itemTitle = asString(obj.title, `第 ${idx + 1} 页`);
      const defaultLayout: SlideLayout =
        idx === 0 ? "cover" : idx === arr.length - 1 ? "closing" : "bullets";
      return {
        id: makeId("out"),
        title: itemTitle,
        layout: normalizeLayout(obj.layout, defaultLayout),
        summary: asString(obj.summary ?? obj.description ?? obj.points),
      };
    })
    .filter((v): v is OutlineItem => v !== null);

  return { title, items };
}

/**
 * Incrementally extract complete slide objects from a partial streaming JSON response
 * containing `"slides": [ {...}, {...}` so the UI can render slides live as tokens arrive.
 */
export function extractPartialSlidesFromStream(streamText: string): Slide[] {
  const slidesKeyIdx = streamText.indexOf('"slides"');
  const searchStart = slidesKeyIdx !== -1 ? slidesKeyIdx : 0;
  const arrStart = streamText.indexOf("[", searchStart);
  if (arrStart === -1) return [];

  const slides: Slide[] = [];
  let i = arrStart + 1;
  while (i < streamText.length) {
    // Find next object start
    while (i < streamText.length && streamText[i] !== "{") {
      if (streamText[i] === "]") return slides;
      i++;
    }
    if (i >= streamText.length) break;

    const objStart = i;
    let depth = 0;
    let inString = false;
    let escape = false;
    let closed = false;

    for (; i < streamText.length; i++) {
      const ch = streamText[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\" && inString) {
        escape = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          const slice = streamText.slice(objStart, i + 1);
          try {
            const parsed = JSON.parse(slice);
            slides.push(normalizeSlide(parsed, slides.length));
          } catch {
            // Ignore malformed fragment and keep scanning
          }
          closed = true;
          i++;
          break;
        }
      }
    }

    if (!closed) break;
  }

  return slides;
}
