import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { Deck, Slide, SlideLayout, ThemeId } from "../types/deck";
import { LAYOUT_META, LAYOUT_OPTIONS, THEME_LIST } from "../lib/themes";
import { ensureSlideContent, makeId } from "../lib/parser";
import { SlideRenderer } from "./SlideRenderer";

interface StudioViewProps {
  deck: Deck;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onUpdateSlide: (index: number, slide: Slide) => void;
  onChangeSlides: (slides: Slide[], nextSelectedIndex?: number) => void;
  onChangeTheme: (themeId: ThemeId) => void;
  onRefineSlide: (index: number, instruction: string) => Promise<void>;
  onGenerateSlideImage: (index: number, prompt: string) => Promise<void>;
  refining: boolean;
  generatingImage: boolean;
  generatingDeck: boolean;
  streamStatus: string;
}

const REFINE_PRESETS = [
  { label: "更精炼", instruction: "压缩每条文案字数，去掉废话，让页面更有演示张力。" },
  { label: "更专业", instruction: "提升表达的专业度与结构化程度，适合高管或技术评审。" },
  { label: "补充细节", instruction: "保留核心结构，为要点补充更具体的数据维度或执行细节。" },
  { label: "补全备注", instruction: "优化并丰富本页的演讲者备注，使其自然流畅、适合口语讲述。" },
];

export const StudioView: React.FC<StudioViewProps> = ({
  deck,
  selectedIndex,
  onSelectIndex,
  onUpdateSlide,
  onChangeSlides,
  onChangeTheme,
  onRefineSlide,
  onGenerateSlideImage,
  refining,
  generatingImage,
  generatingDeck,
  streamStatus,
}) => {
  const [customInstruction, setCustomInstruction] = useState("");
  const currentSlide = deck.slides[selectedIndex] ?? deck.slides[0];

  if (!currentSlide) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-sm">
        当前文稿暂无页面，请返回「规划大纲」生成或手动添加。
      </div>
    );
  }

  const patchSlide = (patch: Partial<Slide>) => {
    const merged = ensureSlideContent({ ...currentSlide, ...patch });
    onUpdateSlide(selectedIndex, merged);
  };

  const addNewSlide = () => {
    const newSlide = ensureSlideContent({
      id: makeId("slide"),
      layout: "bullets",
      title: "新幻灯片",
      subtitle: "点击右侧面板编辑内容或使用 AI 精修",
    });
    const next = [...deck.slides];
    next.splice(selectedIndex + 1, 0, newSlide);
    onChangeSlides(next, selectedIndex + 1);
  };

  const duplicateSlide = (idx: number) => {
    const copy: Slide = {
      ...JSON.parse(JSON.stringify(deck.slides[idx])),
      id: makeId("slide"),
    };
    const next = [...deck.slides];
    next.splice(idx + 1, 0, copy);
    onChangeSlides(next, idx + 1);
  };

  const moveSlide = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= deck.slides.length) return;
    const next = [...deck.slides];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    onChangeSlides(next, target);
  };

  const deleteSlide = (idx: number) => {
    if (deck.slides.length <= 1) return;
    const next = deck.slides.filter((_, i) => i !== idx);
    onChangeSlides(next, Math.min(idx, next.length - 1));
  };

  const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        patchSlide({ imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCustomRefine = async () => {
    const text = customInstruction.trim();
    if (!text) return;
    await onRefineSlide(selectedIndex, text);
    setCustomInstruction("");
  };

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Left Sidebar: Thumbnails */}
      <aside
        className="flex w-48 shrink-0 flex-col overflow-hidden md:w-52"
        style={{
          backgroundColor: "var(--bg-panel)",
          borderRight: "1px solid var(--border)",
        }}
      >
        <div
          className="flex items-center justify-between px-3 py-2.5"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
            幻灯片（{deck.slides.length}）
          </span>
          <button
            type="button"
            onClick={addNewSlide}
            className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          >
            <Plus className="h-3 w-3" />
            <span>新增</span>
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5">
          {deck.slides.map((slide, idx) => {
            const active = idx === selectedIndex;
            return (
              <div
                key={slide.id}
                onClick={() => onSelectIndex(idx)}
                className="group cursor-pointer rounded-lg p-1.5 transition-all"
                style={{
                  backgroundColor: active ? "var(--accent-soft)" : "transparent",
                  border: active
                    ? "1.5px solid var(--accent)"
                    : "1px solid var(--border)",
                }}
              >
                <div className="mb-1 flex items-center justify-between text-[10px]">
                  <span
                    className="font-semibold tabular-nums"
                    style={{ color: active ? "var(--accent)" : "var(--text-muted)" }}
                  >
                    {String(idx + 1).padStart(2, "0")} · {LAYOUT_META[slide.layout].shortLabel}
                  </span>
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSlide(idx, -1);
                      }}
                      disabled={idx === 0}
                      className="rounded p-0.5 disabled:opacity-30"
                      title="上移"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSlide(idx, 1);
                      }}
                      disabled={idx === deck.slides.length - 1}
                      className="rounded p-0.5 disabled:opacity-30"
                      title="下移"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateSlide(idx);
                      }}
                      className="rounded p-0.5"
                      title="复制"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSlide(idx);
                      }}
                      disabled={deck.slides.length <= 1}
                      className="rounded p-0.5 disabled:opacity-30"
                      style={{ color: "var(--danger)" }}
                      title="删除"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="overflow-hidden rounded border border-black/10">
                  <SlideRenderer slide={slide} themeId={deck.themeId} />
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Center Stage: Live 16:9 Canvas + Speaker Notes */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {generatingDeck && streamStatus && (
          <div
            className="flex items-center gap-2 px-4 py-2 text-xs"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{streamStatus}</span>
          </div>
        )}

        <div className="flex min-h-0 flex-1 items-center justify-center p-5">
          <div className="w-full max-w-[920px] overflow-hidden rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.12)] ring-1 ring-black/10">
            <SlideRenderer
              slide={currentSlide}
              themeId={deck.themeId}
              pageNumber={selectedIndex + 1}
              totalPages={deck.slides.length}
            />
          </div>
        </div>

        {/* Speaker Notes Bar */}
        <div
          className="shrink-0 px-4 py-2.5"
          style={{
            backgroundColor: "var(--bg-panel)",
            borderTop: "1px solid var(--border)",
          }}
        >
          <label
            className="mb-1 block text-[11px] font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            演讲者备注（导出 .pptx 与演示模式同步显示）
          </label>
          <textarea
            rows={2}
            value={currentSlide.notes ?? ""}
            onChange={(e) => patchSlide({ notes: e.target.value })}
            placeholder="写下这一页的口播要点或提示…"
            className="w-full resize-none rounded-md px-2.5 py-1.5 text-xs leading-relaxed outline-none"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          />
        </div>
      </main>

      {/* Right Inspector: Theme, Layout, Content, Single-Slide AI Refine */}
      <aside
        className="flex w-72 shrink-0 flex-col overflow-y-auto p-3.5 lg:w-80"
        style={{
          backgroundColor: "var(--bg-panel)",
          borderLeft: "1px solid var(--border)",
        }}
      >
        {/* Single-slide AI Refine (Cost-saving highlight) */}
        <div
          className="rounded-xl p-3"
          style={{
            backgroundColor: "var(--bg-subtle)",
            border: "1px solid var(--border)",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              单页 AI 精修
            </span>
            <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
              仅发送本页 · 省额度
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {REFINE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={refining}
                onClick={() => onRefineSlide(selectedIndex, preset.instruction)}
                className="rounded-md px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-50"
                style={{
                  backgroundColor: "var(--bg-panel)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex gap-1.5">
            <input
              type="text"
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCustomRefine();
              }}
              placeholder="输入本页修改指令…"
              className="min-w-0 flex-1 rounded-md px-2.5 py-1.5 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-panel)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
            <button
              type="button"
              disabled={refining || !customInstruction.trim()}
              onClick={handleCustomRefine}
              className="shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {refining ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "应用"}
            </button>
          </div>
        </div>

        {/* Visual Theme */}
        <div className="mt-4">
          <div className="mb-1.5 text-xs font-semibold">整套视觉主题</div>
          <div className="grid grid-cols-5 gap-1.5">
            {THEME_LIST.map((theme) => {
              const active = deck.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChangeTheme(theme.id)}
                  title={theme.nameZh}
                  className="flex flex-col items-center rounded-md p-1.5"
                  style={{
                    backgroundColor: theme.bg,
                    border: active
                      ? "2px solid var(--accent)"
                      : `1px solid ${theme.border}`,
                  }}
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: theme.accent }}
                  />
                  <span
                    className="mt-1 text-[9px] font-semibold"
                    style={{ color: theme.text }}
                  >
                    {theme.nameZh.slice(0, 2)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Layout Selector */}
        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold">当前页版式</label>
          <select
            value={currentSlide.layout}
            onChange={(e) => patchSlide({ layout: e.target.value as SlideLayout })}
            className="w-full rounded-lg px-2.5 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          >
            {LAYOUT_OPTIONS.map((lay) => (
              <option key={lay} value={lay}>
                {LAYOUT_META[lay].label} — {LAYOUT_META[lay].description}
              </option>
            ))}
          </select>
        </div>

        {/* Core Text Fields */}
        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">页面标题</label>
            <input
              type="text"
              value={currentSlide.title}
              onChange={(e) => patchSlide({ title: e.target.value })}
              className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">副标题 / 说明</label>
            <input
              type="text"
              value={currentSlide.subtitle ?? ""}
              onChange={(e) => patchSlide({ subtitle: e.target.value })}
              className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          {currentSlide.layout === "cover" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold">顶部标签</label>
                <input
                  type="text"
                  value={currentSlide.eyebrow ?? ""}
                  onChange={(e) => patchSlide({ eyebrow: e.target.value })}
                  className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">演讲者 / 日期</label>
                <input
                  type="text"
                  value={currentSlide.author ?? ""}
                  onChange={(e) => patchSlide({ author: e.target.value })}
                  className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
            </>
          )}

          {currentSlide.layout === "closing" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold">收尾金句</label>
                <textarea
                  rows={2}
                  value={currentSlide.quote ?? ""}
                  onChange={(e) => patchSlide({ quote: e.target.value })}
                  className="w-full resize-none rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">落款 / 联系方式</label>
                <input
                  type="text"
                  value={currentSlide.author ?? ""}
                  onChange={(e) => patchSlide({ author: e.target.value })}
                  className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
            </>
          )}

          {(currentSlide.layout === "bullets" ||
            currentSlide.layout === "agenda" ||
            currentSlide.layout === "image-text") && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold">要点内容</span>
                <button
                  type="button"
                  onClick={() =>
                    patchSlide({
                      bullets: [
                        ...(currentSlide.bullets ?? []),
                        { heading: "新增要点", detail: "补充说明…" },
                      ],
                    })
                  }
                  className="text-[11px] font-medium"
                  style={{ color: "var(--accent)" }}
                >
                  + 添加条目
                </button>
              </div>
              <div className="space-y-2">
                {(currentSlide.bullets ?? []).map((b, i) => (
                  <div
                    key={i}
                    className="space-y-1.5 rounded-lg p-2"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={b.heading}
                        onChange={(e) => {
                          const next = [...(currentSlide.bullets ?? [])];
                          next[i] = { ...next[i], heading: e.target.value };
                          patchSlide({ bullets: next });
                        }}
                        className="min-w-0 flex-1 rounded px-2 py-1 text-xs font-semibold outline-none"
                        style={{
                          backgroundColor: "var(--bg-panel)",
                          border: "1px solid var(--border)",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (currentSlide.bullets ?? []).filter((_, idx) => idx !== i);
                          patchSlide({ bullets: next });
                        }}
                        className="p-1"
                        style={{ color: "var(--danger)" }}
                        title="删除条目"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={b.detail}
                      onChange={(e) => {
                        const next = [...(currentSlide.bullets ?? [])];
                        next[i] = { ...next[i], detail: e.target.value };
                        patchSlide({ bullets: next });
                      }}
                      className="w-full resize-none rounded px-2 py-1 text-[11px] outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                        color: "var(--text-secondary)",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentSlide.layout === "two-column" && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">左栏标题</label>
                <input
                  type="text"
                  value={currentSlide.leftTitle ?? ""}
                  onChange={(e) => patchSlide({ leftTitle: e.target.value })}
                  className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                />
                <textarea
                  rows={4}
                  value={(currentSlide.leftBullets ?? []).join("\n")}
                  onChange={(e) =>
                    patchSlide({
                      leftBullets: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="每行一条左栏要点"
                  className="mt-1.5 w-full resize-none rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">右栏标题</label>
                <input
                  type="text"
                  value={currentSlide.rightTitle ?? ""}
                  onChange={(e) => patchSlide({ rightTitle: e.target.value })}
                  className="w-full rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                />
                <textarea
                  rows={4}
                  value={(currentSlide.rightBullets ?? []).join("\n")}
                  onChange={(e) =>
                    patchSlide({
                      rightBullets: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="每行一条右栏要点"
                  className="mt-1.5 w-full resize-none rounded-md px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>
            </div>
          )}

          {currentSlide.layout === "metrics" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">指标卡片</span>
                {(currentSlide.metrics?.length ?? 0) < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      patchSlide({
                        metrics: [
                          ...(currentSlide.metrics ?? []),
                          { value: "100%", label: "新指标", caption: "补充说明" },
                        ],
                      })
                    }
                    className="text-[11px] font-medium"
                    style={{ color: "var(--accent)" }}
                  >
                    + 添加指标
                  </button>
                )}
              </div>
              {(currentSlide.metrics ?? []).map((m, i) => (
                <div
                  key={i}
                  className="space-y-1.5 rounded-lg p-2"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={m.value}
                      onChange={(e) => {
                        const next = [...(currentSlide.metrics ?? [])];
                        next[i] = { ...next[i], value: e.target.value };
                        patchSlide({ metrics: next });
                      }}
                      className="w-20 rounded px-2 py-1 text-xs font-bold outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                      }}
                    />
                    <input
                      type="text"
                      value={m.label}
                      onChange={(e) => {
                        const next = [...(currentSlide.metrics ?? [])];
                        next[i] = { ...next[i], label: e.target.value };
                        patchSlide({ metrics: next });
                      }}
                      className="min-w-0 flex-1 rounded px-2 py-1 text-xs font-semibold outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    value={m.caption}
                    onChange={(e) => {
                      const next = [...(currentSlide.metrics ?? [])];
                      next[i] = { ...next[i], caption: e.target.value };
                      patchSlide({ metrics: next });
                    }}
                    className="w-full rounded px-2 py-1 text-[11px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-panel)",
                      border: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {currentSlide.layout === "timeline" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">时间线节点</span>
                {(currentSlide.steps?.length ?? 0) < 5 && (
                  <button
                    type="button"
                    onClick={() =>
                      patchSlide({
                        steps: [
                          ...(currentSlide.steps ?? []),
                          {
                            phase: `阶段 ${(currentSlide.steps?.length ?? 0) + 1}`,
                            title: "新增里程碑",
                            detail: "关键交付物说明",
                          },
                        ],
                      })
                    }
                    className="text-[11px] font-medium"
                    style={{ color: "var(--accent)" }}
                  >
                    + 添加阶段
                  </button>
                )}
              </div>
              {(currentSlide.steps ?? []).map((st, i) => (
                <div
                  key={i}
                  className="space-y-1.5 rounded-lg p-2"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={st.phase}
                      onChange={(e) => {
                        const next = [...(currentSlide.steps ?? [])];
                        next[i] = { ...next[i], phase: e.target.value };
                        patchSlide({ steps: next });
                      }}
                      className="w-20 rounded px-2 py-1 text-xs font-semibold outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                      }}
                    />
                    <input
                      type="text"
                      value={st.title}
                      onChange={(e) => {
                        const next = [...(currentSlide.steps ?? [])];
                        next[i] = { ...next[i], title: e.target.value };
                        patchSlide({ steps: next });
                      }}
                      className="min-w-0 flex-1 rounded px-2 py-1 text-xs font-semibold outline-none"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    value={st.detail}
                    onChange={(e) => {
                      const next = [...(currentSlide.steps ?? [])];
                      next[i] = { ...next[i], detail: e.target.value };
                      patchSlide({ steps: next });
                    }}
                    className="w-full rounded px-2 py-1 text-[11px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-panel)",
                      border: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {currentSlide.layout === "image-text" && (
            <div
              className="space-y-2 rounded-lg p-2.5"
              style={{
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border)",
              }}
            >
              <div className="text-xs font-semibold">本页配图（按需生成 / 本地上传）</div>
              <textarea
                rows={3}
                value={currentSlide.imagePrompt ?? ""}
                onChange={(e) => patchSlide({ imagePrompt: e.target.value })}
                placeholder="输入配图描述（建议英文以获得更稳定画质）…"
                className="w-full resize-none rounded px-2 py-1.5 text-[11px] outline-none"
                style={{
                  backgroundColor: "var(--bg-panel)",
                  border: "1px solid var(--border)",
                }}
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={generatingImage || !(currentSlide.imagePrompt || currentSlide.title).trim()}
                  onClick={() =>
                    onGenerateSlideImage(
                      selectedIndex,
                      (currentSlide.imagePrompt || currentSlide.title).trim()
                    )
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {generatingImage ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>生图中…</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>AI 生成配图</span>
                    </>
                  )}
                </button>

                <label
                  className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: "var(--bg-panel)",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>上传</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLocalImageUpload}
                  />
                </label>
              </div>
              {currentSlide.imageUrl && (
                <button
                  type="button"
                  onClick={() => patchSlide({ imageUrl: undefined })}
                  className="text-[11px]"
                  style={{ color: "var(--danger)" }}
                >
                  清除当前配图
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
