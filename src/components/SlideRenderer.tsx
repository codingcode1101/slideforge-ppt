import React, { useLayoutEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";
import type { Slide, ThemeId } from "../types/deck";
import { SLIDE_THEMES } from "../lib/themes";

interface SlideRendererProps {
  slide: Slide;
  themeId: ThemeId;
  pageNumber?: number;
  totalPages?: number;
  className?: string;
}

const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;

/**
 * Renders any slide at an exact 960x540 (16:9) layout and scales it cleanly
 * to fit its container (thumbnail, main editor canvas, or full-screen stage).
 */
export const SlideRenderer: React.FC<SlideRendererProps> = ({
  slide,
  themeId,
  pageNumber,
  totalPages,
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const s = Math.min(rect.width / BASE_WIDTH, rect.height / BASE_HEIGHT);
        setScale(s);
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const theme = SLIDE_THEMES[themeId] ?? SLIDE_THEMES["swiss-editorial"];

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-video overflow-hidden select-none ${className}`}
      style={{ backgroundColor: theme.bg }}
    >
      <div
        style={{
          width: BASE_WIDTH,
          height: BASE_HEIGHT,
          transform: `scale(${scale ?? 1})`,
          transformOrigin: "top left",
          opacity: scale === null ? 0 : 1,
          backgroundColor: theme.bg,
          color: theme.text,
          fontFamily: theme.cssFont,
        }}
        className="relative overflow-hidden"
      >
        {renderSlideContent(slide, theme, pageNumber, totalPages)}
      </div>
    </div>
  );
};

function renderSlideContent(
  slide: Slide,
  theme: (typeof SLIDE_THEMES)[ThemeId],
  pageNumber?: number,
  totalPages?: number
) {
  if (slide.layout === "cover") {
    return (
      <div className="relative flex h-full w-full flex-col justify-center px-20 py-14">
        <div
          className="absolute left-0 top-0 h-full w-4"
          style={{ backgroundColor: theme.accent }}
        />
        {slide.eyebrow && (
          <div
            className="mb-4 text-xs font-bold tracking-[0.16em]"
            style={{ color: theme.accent }}
          >
            {slide.eyebrow}
          </div>
        )}
        <h1 className="max-w-[780px] text-[46px] font-bold leading-[1.15] tracking-tight">
          {slide.title}
        </h1>
        {slide.subtitle && (
          <p
            className="mt-5 max-w-[720px] text-[20px] leading-[1.5]"
            style={{ color: theme.textMuted }}
          >
            {slide.subtitle}
          </p>
        )}
        <div
          className="mt-10 h-[3px] w-28"
          style={{ backgroundColor: theme.accent }}
        />
        {slide.author && (
          <div className="mt-4 text-[14px]" style={{ color: theme.textMuted }}>
            {slide.author}
          </div>
        )}
      </div>
    );
  }

  if (slide.layout === "closing") {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center px-20 text-center">
        <div
          className="absolute bottom-0 left-0 h-3 w-full"
          style={{ backgroundColor: theme.accent }}
        />
        <h2 className="max-w-[760px] text-[42px] font-bold leading-tight tracking-tight">
          {slide.title}
        </h2>
        {slide.quote && (
          <p
            className="mt-6 max-w-[680px] text-[22px] italic leading-relaxed"
            style={{ color: theme.accent }}
          >
            “{slide.quote}”
          </p>
        )}
        {(slide.subtitle || slide.author) && (
          <div className="mt-8 text-[15px]" style={{ color: theme.textMuted }}>
            {[slide.subtitle, slide.author].filter(Boolean).join("  ·  ")}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col px-12 pb-8 pt-9">
      {/* Header */}
      <div className="shrink-0">
        <div
          className="mb-2.5 h-1 w-10 rounded-full"
          style={{ backgroundColor: theme.accent }}
        />
        <h2 className="text-[28px] font-bold leading-tight tracking-tight">
          {slide.title}
        </h2>
        {slide.subtitle && (
          <p
            className="mt-1.5 text-[14px] leading-snug"
            style={{ color: theme.textMuted }}
          >
            {slide.subtitle}
          </p>
        )}
      </div>

      {/* Body */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col justify-center">
        {slide.layout === "agenda" && (
          <div
            className={`grid gap-3 ${
              (slide.bullets?.length ?? 0) > 4 ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            {(slide.bullets ?? []).slice(0, 6).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-4 rounded-lg px-5 py-3.5"
                style={{
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <span
                  className="text-[22px] font-bold tabular-nums"
                  style={{ color: theme.accent }}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="text-[16px] font-semibold leading-snug">
                    {item.heading}
                  </div>
                  {item.detail && (
                    <div
                      className="mt-0.5 text-[13px] leading-snug"
                      style={{ color: theme.textMuted }}
                    >
                      {item.detail}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {slide.layout === "bullets" && (
          <div className="flex flex-col gap-3">
            {(slide.bullets ?? []).slice(0, 5).map((item, idx) => (
              <div
                key={idx}
                className="relative overflow-hidden rounded-lg px-5 py-3.5 pl-6"
                style={{
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <div
                  className="absolute left-0 top-0 h-full w-1.5"
                  style={{ backgroundColor: theme.accent }}
                />
                <div className="text-[16px] font-semibold leading-snug">
                  {item.heading}
                </div>
                {item.detail && (
                  <div
                    className="mt-1 text-[13.5px] leading-relaxed"
                    style={{ color: theme.textMuted }}
                  >
                    {item.detail}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {slide.layout === "two-column" && (
          <div className="grid h-full grid-cols-2 gap-5">
            <div
              className="flex flex-col rounded-xl p-6"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
              }}
            >
              <div className="text-[18px] font-bold">{slide.leftTitle || "左侧主题"}</div>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed">
                {(slide.leftBullets ?? []).map((txt, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: theme.textMuted }}
                    />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="flex flex-col rounded-xl p-6"
              style={{
                backgroundColor: theme.accentSoft,
                border: `1px solid ${theme.accent}`,
              }}
            >
              <div className="text-[18px] font-bold" style={{ color: theme.accent }}>
                {slide.rightTitle || "右侧主题"}
              </div>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed">
                {(slide.rightBullets ?? []).map((txt, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: theme.accent }}
                    />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {slide.layout === "metrics" && (
          <div
            className="grid gap-5"
            style={{
              gridTemplateColumns: `repeat(${Math.min(
                Math.max(slide.metrics?.length ?? 3, 1),
                4
              )}, minmax(0, 1fr))`,
            }}
          >
            {(slide.metrics ?? []).slice(0, 4).map((m, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-xl p-6"
                style={{
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                  borderTop: `4px solid ${theme.accent}`,
                  minHeight: 260,
                }}
              >
                <div
                  className="text-[44px] font-extrabold leading-none tracking-tight"
                  style={{ color: theme.accent }}
                >
                  {m.value}
                </div>
                <div className="mt-6">
                  <div className="text-[17px] font-bold">{m.label}</div>
                  {m.caption && (
                    <div
                      className="mt-2 text-[13px] leading-relaxed"
                      style={{ color: theme.textMuted }}
                    >
                      {m.caption}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {slide.layout === "timeline" && (
          <div className="relative flex flex-col justify-center">
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: `repeat(${Math.min(
                  Math.max(slide.steps?.length ?? 3, 1),
                  5
                )}, minmax(0, 1fr))`,
              }}
            >
              {(slide.steps ?? []).slice(0, 5).map((step, idx) => (
                <div key={idx} className="flex flex-col">
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className="inline-block rounded-full px-3 py-1 text-[12px] font-bold"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.accentText,
                      }}
                    >
                      {step.phase}
                    </span>
                    <div
                      className="h-[2px] flex-1"
                      style={{ backgroundColor: theme.border }}
                    />
                  </div>
                  <div
                    className="flex-1 rounded-xl p-4"
                    style={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.border}`,
                      minHeight: 215,
                    }}
                  >
                    <div className="text-[16px] font-bold leading-snug">
                      {step.title}
                    </div>
                    <p
                      className="mt-2 text-[13px] leading-relaxed"
                      style={{ color: theme.textMuted }}
                    >
                      {step.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide.layout === "image-text" && (
          <div className="grid h-full grid-cols-12 gap-5">
            <div className="col-span-6 flex flex-col justify-center gap-3">
              {(slide.bullets ?? []).slice(0, 4).map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-lg px-4 py-3"
                  style={{
                    backgroundColor: theme.surface,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  <div className="text-[15px] font-semibold">{item.heading}</div>
                  {item.detail && (
                    <div
                      className="mt-1 text-[12.5px] leading-relaxed"
                      style={{ color: theme.textMuted }}
                    >
                      {item.detail}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div
              className="col-span-6 flex items-center justify-center overflow-hidden rounded-xl"
              style={{
                backgroundColor: theme.surfaceAlt,
                border: `1px ${slide.imageUrl ? "solid" : "dashed"} ${theme.border}`,
              }}
            >
              {slide.imageUrl ? (
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex flex-col items-center px-8 text-center"
                  style={{ color: theme.textMuted }}
                >
                  <ImageIcon className="mb-3 h-9 w-9 opacity-60" />
                  <div className="text-[13px] font-medium">等待生成或上传配图</div>
                  {slide.imagePrompt && (
                    <p className="mt-2 line-clamp-4 text-[11.5px] opacity-80">
                      {slide.imagePrompt}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {pageNumber != null && totalPages != null && (
        <div
          className="mt-4 flex shrink-0 items-center justify-between pt-2 text-[11px]"
          style={{
            borderTop: `1px solid ${theme.border}`,
            color: theme.textMuted,
          }}
        >
          <span>SlideForge</span>
          <span className="tabular-nums">
            {pageNumber} / {totalPages}
          </span>
        </div>
      )}
    </div>
  );
}
