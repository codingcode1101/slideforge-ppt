import React from "react";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import type {
  AudienceType,
  GenerationConfig,
  LlmModelOption,
  OutlineItem,
  SlideLayout,
} from "../types/deck";
import { LAYOUT_META, LAYOUT_OPTIONS, THEME_LIST } from "../lib/themes";
import { makeId } from "../lib/parser";

interface PlanViewProps {
  config: GenerationConfig;
  onConfigChange: (patch: Partial<GenerationConfig>) => void;
  models: LlmModelOption[];
  outline: OutlineItem[];
  onOutlineChange: (next: OutlineItem[]) => void;
  onGenerateOutline: () => void;
  onGenerateDeck: () => void;
  generatingOutline: boolean;
  generatingDeck: boolean;
  streamStatus: string;
  connectedMode: "anna" | "standalone";
}

const AUDIENCE_ITEMS: { id: AudienceType; label: string }[] = [
  { id: "tech-talk", label: "技术分享" },
  { id: "business-pitch", label: "商业汇报" },
  { id: "product-launch", label: "产品发布" },
  { id: "academic-defense", label: "学术答辩" },
];

const QUICK_TOPICS = [
  "2026 企业级 AI Agent 架构演进与落地实践",
  "面向中小团队的 SaaS 产品 Q3 增长复盘",
  "多模态大模型在工业质检中的工程化应用",
];

export const PlanView: React.FC<PlanViewProps> = ({
  config,
  onConfigChange,
  models,
  outline,
  onOutlineChange,
  onGenerateOutline,
  onGenerateDeck,
  generatingOutline,
  generatingDeck,
  streamStatus,
  connectedMode,
}) => {
  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= outline.length) return;
    const copy = [...outline];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onOutlineChange(copy);
  };

  const updateItem = (index: number, patch: Partial<OutlineItem>) => {
    const copy = outline.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onOutlineChange(copy);
  };

  const removeItem = (index: number) => {
    onOutlineChange(outline.filter((_, i) => i !== index));
  };

  const addItem = () => {
    onOutlineChange([
      ...outline,
      {
        id: makeId("out"),
        title: "新增页面标题",
        layout: "bullets",
        summary: "简述本页要传达的核心信息",
      },
    ]);
  };

  const selectedModel = models.find((m) => m.id === config.modelId) ?? models[0];

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-auto p-4 lg:grid-cols-12">
      {/* Left column: Prompt & Parameters */}
      <section
        className="flex flex-col gap-4 rounded-xl p-5 lg:col-span-5"
        style={{
          backgroundColor: "var(--bg-panel)",
          border: "1px solid var(--border)",
        }}
      >
        <div>
          <h2 className="text-base font-bold">1. 描述你要制作的演示文稿</h2>
          <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
            先生成轻量大纲再流式成稿，既能把控叙事结构，又能显著节省 Anna Compute Units。
          </p>
        </div>

        {/* Topic */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold">演示主题</label>
          <input
            type="text"
            value={config.topic}
            onChange={(e) => onConfigChange({ topic: e.target.value })}
            placeholder="例如：面向全栈团队的 AI 应用工程化实践"
            className="rounded-lg px-3 py-2 text-sm outline-none"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          />
          <div className="mt-1 flex flex-wrap gap-1.5">
            {QUICK_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onConfigChange({ topic: t })}
                className="rounded-md px-2 py-1 text-[11px] transition-colors"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Source notes */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold">参考资料 / 原始要点（可选）</label>
          <textarea
            rows={4}
            value={config.sourceNotes}
            onChange={(e) => onConfigChange({ sourceNotes: e.target.value })}
            placeholder="粘贴你的会议纪要、论文摘要、产品 PRD 或关键数据，AI 会优先提炼其中的真实信息…"
            className="resize-none rounded-lg px-3 py-2 text-xs leading-relaxed outline-none"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        {/* Audience + Slide count + Language */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold">演讲场景</label>
            <select
              value={config.audience}
              onChange={(e) => onConfigChange({ audience: e.target.value as AudienceType })}
              className="rounded-lg px-2.5 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              {AUDIENCE_ITEMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">页数</label>
              <select
                value={config.slideCount}
                onChange={(e) => onConfigChange({ slideCount: Number(e.target.value) })}
                className="rounded-lg px-2 py-2 text-xs outline-none"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                {[5, 6, 7, 8, 10, 12].map((n) => (
                  <option key={n} value={n}>
                    {n} 页
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold">语言</label>
              <select
                value={config.language}
                onChange={(e) =>
                  onConfigChange({ language: e.target.value as "zh-CN" | "en-US" })
                }
                className="rounded-lg px-2 py-2 text-xs outline-none"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                <option value="zh-CN">中文</option>
                <option value="en-US">English</option>
              </select>
            </div>
          </div>
        </div>

        {/* Visual Theme Picker */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold">视觉主题（同步应用到 PPTX 与分享页）</label>
          <div className="grid grid-cols-5 gap-2">
            {THEME_LIST.map((theme) => {
              const active = config.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onConfigChange({ themeId: theme.id })}
                  className="flex flex-col items-start rounded-lg p-2 text-left transition-all"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.text,
                    border: active
                      ? "2px solid var(--accent)"
                      : `1px solid ${theme.border}`,
                  }}
                >
                  <div className="flex items-center gap-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: theme.accent }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: theme.text }}
                    />
                  </div>
                  <span className="mt-2 truncate text-[11px] font-semibold">
                    {theme.nameZh}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Model Selector (Cost-aware) */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold">AI 模型（已按低倍率优先排序）</label>
            {selectedModel && (
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
              >
                倍率 {selectedModel.costMultiplier}x
              </span>
            )}
          </div>
          <select
            value={config.modelId}
            onChange={(e) => onConfigChange({ modelId: e.target.value })}
            className="rounded-lg px-2.5 py-2 text-xs outline-none"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.recommended ? "★ " : ""}
                {m.label} ({m.costMultiplier}x CU)
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onGenerateOutline}
          disabled={!config.topic.trim() || generatingOutline || generatingDeck}
          className="mt-auto flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-50"
          style={{ backgroundColor: "var(--accent)" }}
        >
          {generatingOutline ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>正在规划大纲…</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>生成结构化大纲</span>
            </>
          )}
        </button>

        {connectedMode === "standalone" && (
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            当前为独立预览模式：AI 生成需运行在 Anna 平台或 `anna-app dev` 中；你仍可直接切换到「幻灯片工作台」体验编辑、演示与导出 PPTX。
          </p>
        )}
      </section>

      {/* Right column: Editable Outline */}
      <section
        className="flex flex-col gap-3 rounded-xl p-5 lg:col-span-7"
        style={{
          backgroundColor: "var(--bg-panel)",
          border: "1px solid var(--border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">2. 审阅与调整大纲（共 {outline.length} 页）</h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
              可以修改标题、调整每页版式与顺序，确认无误后再生成完整幻灯片。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>添加一页</span>
            </button>

            <button
              type="button"
              onClick={onGenerateDeck}
              disabled={outline.length === 0 || generatingDeck || generatingOutline}
              className="flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity disabled:opacity-50"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {generatingDeck ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>流式生成中…</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>按大纲生成幻灯片</span>
                </>
              )}
            </button>
          </div>
        </div>

        {streamStatus && (
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent)",
            }}
          >
            {(generatingOutline || generatingDeck) && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            )}
            <span>{streamStatus}</span>
          </div>
        )}

        {outline.length === 0 ? (
          <div
            className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed p-10 text-center"
            style={{
              borderColor: "var(--border-strong)",
              color: "var(--text-muted)",
            }}
          >
            <Sparkles className="mb-3 h-7 w-7 opacity-60" />
            <div className="text-sm font-medium">还没有大纲</div>
            <p className="mt-1 max-w-sm text-xs leading-relaxed">
              在左侧输入主题后点击「生成结构化大纲」，或者点击右上角「添加一页」手动构建大纲。
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
            {outline.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-lg p-3"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                }}
              >
                <div
                  className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold tabular-nums"
                  style={{
                    backgroundColor: "var(--bg-panel)",
                    border: "1px solid var(--border)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {idx + 1}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                      className="min-w-[160px] flex-1 rounded px-2 py-1 text-sm font-semibold outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                        color: "var(--text-primary)",
                      }}
                    />
                    <select
                      value={item.layout}
                      onChange={(e) =>
                        updateItem(idx, { layout: e.target.value as SlideLayout })
                      }
                      className="rounded px-2 py-1 text-xs outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {LAYOUT_OPTIONS.map((lay) => (
                        <option key={lay} value={lay}>
                          {LAYOUT_META[lay].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={item.summary}
                    onChange={(e) => updateItem(idx, { summary: e.target.value })}
                    placeholder="本页核心表达要点…"
                    className="rounded px-2 py-1 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-panel)",
                      border: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="rounded p-1 disabled:opacity-30"
                    style={{ color: "var(--text-secondary)" }}
                    title="上移"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === outline.length - 1}
                    className="rounded p-1 disabled:opacity-30"
                    style={{ color: "var(--text-secondary)" }}
                    title="下移"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="rounded p-1"
                    style={{ color: "var(--danger)" }}
                    title="删除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
