import PptxGenJS from "pptxgenjs";
import type { Deck, Slide } from "../types/deck";
import { SLIDE_THEMES, type SlideTheme } from "./themes";

function hex(color: string): string {
  return color.replace(/^#/, "").toUpperCase();
}

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*\u0000-\u001F]/g, "").trim();
  return cleaned.slice(0, 60) || "slideforge-presentation";
}

function addHeader(
  pptxSlide: PptxGenJS.Slide,
  slide: Slide,
  theme: SlideTheme,
  pageIndex: number,
  totalPages: number
): void {
  // Subtle top accent bar
  pptxSlide.addShape("rect", {
    x: 0.65,
    y: 0.42,
    w: 0.55,
    h: 0.06,
    fill: { color: hex(theme.accent) },
    line: { color: hex(theme.accent), width: 0 },
  });

  // Slide title
  pptxSlide.addText(slide.title, {
    x: 0.65,
    y: 0.56,
    w: 11.8,
    h: 0.62,
    fontFace: theme.pptxFont,
    fontSize: 26,
    bold: true,
    color: hex(theme.text),
    valign: "middle",
  });

  // Optional subtitle
  if (slide.subtitle) {
    pptxSlide.addText(slide.subtitle, {
      x: 0.65,
      y: 1.18,
      w: 11.8,
      h: 0.42,
      fontFace: theme.pptxFont,
      fontSize: 13.5,
      color: hex(theme.textMuted),
      valign: "top",
    });
  }

  // Footer divider & page number
  pptxSlide.addShape("line", {
    x: 0.65,
    y: 6.92,
    w: 12.03,
    h: 0,
    line: { color: hex(theme.border), width: 0.75 },
  });
  pptxSlide.addText(`${pageIndex + 1} / ${totalPages}`, {
    x: 11.4,
    y: 7.0,
    w: 1.3,
    h: 0.3,
    fontFace: theme.pptxFont,
    fontSize: 10,
    color: hex(theme.textMuted),
    align: "right",
  });
}

function renderSlideToPptx(
  pptx: PptxGenJS,
  slide: Slide,
  theme: SlideTheme,
  index: number,
  total: number
): void {
  const s = pptx.addSlide();
  s.background = { color: hex(theme.bg) };

  if (slide.notes) {
    s.addNotes(slide.notes);
  }

  if (slide.layout === "cover") {
    // Left vertical accent band
    s.addShape("rect", {
      x: 0,
      y: 0,
      w: 0.24,
      h: 7.5,
      fill: { color: hex(theme.accent) },
      line: { color: hex(theme.accent), width: 0 },
    });

    if (slide.eyebrow) {
      s.addText(slide.eyebrow, {
        x: 1.0,
        y: 1.75,
        w: 10.5,
        h: 0.38,
        fontFace: theme.pptxFont,
        fontSize: 12,
        bold: true,
        color: hex(theme.accent),
        charSpacing: 2,
      });
    }

    s.addText(slide.title, {
      x: 1.0,
      y: 2.25,
      w: 11.0,
      h: 1.65,
      fontFace: theme.pptxFont,
      fontSize: 40,
      bold: true,
      color: hex(theme.text),
      valign: "middle",
    });

    if (slide.subtitle) {
      s.addText(slide.subtitle, {
        x: 1.0,
        y: 4.05,
        w: 10.2,
        h: 0.95,
        fontFace: theme.pptxFont,
        fontSize: 18,
        color: hex(theme.textMuted),
        valign: "top",
      });
    }

    s.addShape("line", {
      x: 1.0,
      y: 5.85,
      w: 2.6,
      h: 0,
      line: { color: hex(theme.accent), width: 2 },
    });

    if (slide.author) {
      s.addText(slide.author, {
        x: 1.0,
        y: 6.08,
        w: 10.0,
        h: 0.4,
        fontFace: theme.pptxFont,
        fontSize: 12.5,
        color: hex(theme.textMuted),
      });
    }
    return;
  }

  if (slide.layout === "closing") {
    s.addShape("rect", {
      x: 0,
      y: 7.26,
      w: 13.33,
      h: 0.24,
      fill: { color: hex(theme.accent) },
      line: { color: hex(theme.accent), width: 0 },
    });

    s.addText(slide.title, {
      x: 1.1,
      y: 2.0,
      w: 11.13,
      h: 1.2,
      fontFace: theme.pptxFont,
      fontSize: 36,
      bold: true,
      color: hex(theme.text),
      align: "center",
      valign: "middle",
    });

    if (slide.quote) {
      s.addText(`“${slide.quote}”`, {
        x: 1.6,
        y: 3.45,
        w: 10.13,
        h: 1.1,
        fontFace: theme.pptxFont,
        fontSize: 19,
        italic: true,
        color: hex(theme.accent),
        align: "center",
        valign: "middle",
      });
    }

    if (slide.subtitle || slide.author) {
      s.addText([slide.subtitle, slide.author].filter(Boolean).join("  ·  "), {
        x: 1.5,
        y: 5.15,
        w: 10.33,
        h: 0.5,
        fontFace: theme.pptxFont,
        fontSize: 13,
        color: hex(theme.textMuted),
        align: "center",
      });
    }
    return;
  }

  addHeader(s, slide, theme, index, total);
  const bodyY = slide.subtitle ? 1.82 : 1.48;

  if (slide.layout === "agenda") {
    const items = (slide.bullets ?? []).slice(0, 6);
    const cols = items.length > 4 ? 2 : 1;
    const rowH = cols === 1 ? Math.min(1.12, 4.7 / Math.max(items.length, 1)) : 1.42;

    items.forEach((item, idx) => {
      const col = cols === 2 ? idx % 2 : 0;
      const row = cols === 2 ? Math.floor(idx / 2) : idx;
      const x = cols === 2 ? 0.65 + col * 6.2 : 0.65;
      const w = cols === 2 ? 5.85 : 12.0;
      const y = bodyY + row * (rowH + 0.14);

      s.addShape("roundRect", {
        x,
        y,
        w,
        h: rowH,
        rectRadius: 0.08,
        fill: { color: hex(theme.surface) },
        line: { color: hex(theme.border), width: 0.8 },
      });

      s.addText(String(idx + 1).padStart(2, "0"), {
        x: x + 0.2,
        y: y + 0.14,
        w: 0.72,
        h: rowH - 0.28,
        fontFace: theme.pptxFont,
        fontSize: 20,
        bold: true,
        color: hex(theme.accent),
        valign: "middle",
      });

      s.addText(
        [
          { text: item.heading + (item.detail ? "\n" : ""), options: { bold: true, fontSize: 15, color: hex(theme.text) } },
          ...(item.detail
            ? [{ text: item.detail, options: { fontSize: 12.5, color: hex(theme.textMuted) } }]
            : []),
        ],
        {
          x: x + 0.98,
          y: y + 0.12,
          w: w - 1.2,
          h: rowH - 0.24,
          fontFace: theme.pptxFont,
          valign: "middle",
        }
      );
    });
    return;
  }

  if (slide.layout === "bullets") {
    const items = (slide.bullets ?? []).slice(0, 5);
    const cardH = Math.min(1.15, 4.75 / Math.max(items.length, 1));
    items.forEach((item, idx) => {
      const y = bodyY + idx * (cardH + 0.14);
      s.addShape("roundRect", {
        x: 0.65,
        y,
        w: 12.03,
        h: cardH,
        rectRadius: 0.08,
        fill: { color: hex(theme.surface) },
        line: { color: hex(theme.border), width: 0.75 },
      });
      s.addShape("rect", {
        x: 0.65,
        y,
        w: 0.1,
        h: cardH,
        fill: { color: hex(theme.accent) },
        line: { color: hex(theme.accent), width: 0 },
      });
      s.addText(
        [
          { text: item.heading + (item.detail ? "\n" : ""), options: { bold: true, fontSize: 15.5, color: hex(theme.text) } },
          ...(item.detail
            ? [{ text: item.detail, options: { fontSize: 13, color: hex(theme.textMuted) } }]
            : []),
        ],
        {
          x: 0.95,
          y: y + 0.1,
          w: 11.5,
          h: cardH - 0.2,
          fontFace: theme.pptxFont,
          valign: "middle",
        }
      );
    });
    return;
  }

  if (slide.layout === "two-column") {
    const colW = 5.82;
    const colH = 4.82;
    const columns = [
      { x: 0.65, title: slide.leftTitle || "左侧主题", items: slide.leftBullets ?? [], accent: false },
      { x: 6.85, title: slide.rightTitle || "右侧主题", items: slide.rightBullets ?? [], accent: true },
    ];

    columns.forEach((col) => {
      s.addShape("roundRect", {
        x: col.x,
        y: bodyY,
        w: colW,
        h: colH,
        rectRadius: 0.1,
        fill: { color: hex(col.accent ? theme.accentSoft : theme.surface) },
        line: { color: hex(col.accent ? theme.accent : theme.border), width: col.accent ? 1.2 : 0.8 },
      });

      s.addText(col.title, {
        x: col.x + 0.28,
        y: bodyY + 0.24,
        w: colW - 0.56,
        h: 0.46,
        fontFace: theme.pptxFont,
        fontSize: 17,
        bold: true,
        color: hex(col.accent ? theme.accent : theme.text),
      });

      const bulletRuns = col.items.map((txt) => ({
        text: txt,
        options: {
          bullet: true,
          fontSize: 13.5,
          color: hex(theme.text),
          paraSpaceAfter: 10,
        },
      }));

      if (bulletRuns.length > 0) {
        s.addText(bulletRuns, {
          x: col.x + 0.28,
          y: bodyY + 0.86,
          w: colW - 0.56,
          h: colH - 1.1,
          fontFace: theme.pptxFont,
          valign: "top",
        });
      }
    });
    return;
  }

  if (slide.layout === "metrics") {
    const metrics = (slide.metrics ?? []).slice(0, 4);
    const gap = 0.28;
    const cardW = (12.03 - gap * (Math.max(metrics.length, 1) - 1)) / Math.max(metrics.length, 1);

    metrics.forEach((m, idx) => {
      const x = 0.65 + idx * (cardW + gap);
      s.addShape("roundRect", {
        x,
        y: bodyY + 0.3,
        w: cardW,
        h: 3.9,
        rectRadius: 0.1,
        fill: { color: hex(theme.surface) },
        line: { color: hex(theme.border), width: 0.9 },
      });
      s.addShape("rect", {
        x,
        y: bodyY + 0.3,
        w: cardW,
        h: 0.1,
        fill: { color: hex(theme.accent) },
        line: { color: hex(theme.accent), width: 0 },
      });

      s.addText(m.value, {
        x: x + 0.24,
        y: bodyY + 0.82,
        w: cardW - 0.48,
        h: 1.05,
        fontFace: theme.pptxFont,
        fontSize: 38,
        bold: true,
        color: hex(theme.accent),
        valign: "middle",
      });
      s.addText(m.label, {
        x: x + 0.24,
        y: bodyY + 1.98,
        w: cardW - 0.48,
        h: 0.5,
        fontFace: theme.pptxFont,
        fontSize: 16,
        bold: true,
        color: hex(theme.text),
      });
      if (m.caption) {
        s.addText(m.caption, {
          x: x + 0.24,
          y: bodyY + 2.58,
          w: cardW - 0.48,
          h: 1.3,
          fontFace: theme.pptxFont,
          fontSize: 12.5,
          color: hex(theme.textMuted),
          valign: "top",
        });
      }
    });
    return;
  }

  if (slide.layout === "timeline") {
    const steps = (slide.steps ?? []).slice(0, 5);
    const gap = 0.22;
    const stepW = (12.03 - gap * (Math.max(steps.length, 1) - 1)) / Math.max(steps.length, 1);

    // Connecting horizontal bar
    s.addShape("line", {
      x: 0.95,
      y: bodyY + 0.65,
      w: 11.4,
      h: 0,
      line: { color: hex(theme.border), width: 2 },
    });

    steps.forEach((step, idx) => {
      const x = 0.65 + idx * (stepW + gap);
      // Phase pill
      s.addShape("roundRect", {
        x,
        y: bodyY + 0.42,
        w: Math.min(1.5, stepW * 0.7),
        h: 0.44,
        rectRadius: 0.2,
        fill: { color: hex(theme.accent) },
        line: { color: hex(theme.accent), width: 0 },
      });
      s.addText(step.phase, {
        x,
        y: bodyY + 0.42,
        w: Math.min(1.5, stepW * 0.7),
        h: 0.44,
        fontFace: theme.pptxFont,
        fontSize: 11.5,
        bold: true,
        color: hex(theme.accentText),
        align: "center",
        valign: "middle",
      });

      s.addShape("roundRect", {
        x,
        y: bodyY + 1.12,
        w: stepW,
        h: 3.35,
        rectRadius: 0.08,
        fill: { color: hex(theme.surface) },
        line: { color: hex(theme.border), width: 0.8 },
      });

      s.addText(step.title, {
        x: x + 0.2,
        y: bodyY + 1.32,
        w: stepW - 0.4,
        h: 0.6,
        fontFace: theme.pptxFont,
        fontSize: 15,
        bold: true,
        color: hex(theme.text),
      });

      s.addText(step.detail, {
        x: x + 0.2,
        y: bodyY + 1.98,
        w: stepW - 0.4,
        h: 2.2,
        fontFace: theme.pptxFont,
        fontSize: 12.5,
        color: hex(theme.textMuted),
        valign: "top",
      });
    });
    return;
  }

  if (slide.layout === "image-text") {
    const items = (slide.bullets ?? []).slice(0, 4);
    const leftW = 6.1;
    const itemH = Math.min(1.38, 4.6 / Math.max(items.length, 1));

    items.forEach((item, idx) => {
      const y = bodyY + idx * (itemH + 0.14);
      s.addShape("roundRect", {
        x: 0.65,
        y,
        w: leftW,
        h: itemH,
        rectRadius: 0.08,
        fill: { color: hex(theme.surface) },
        line: { color: hex(theme.border), width: 0.75 },
      });
      s.addText(
        [
          { text: item.heading + (item.detail ? "\n" : ""), options: { bold: true, fontSize: 14.5, color: hex(theme.text) } },
          ...(item.detail
            ? [{ text: item.detail, options: { fontSize: 12.5, color: hex(theme.textMuted) } }]
            : []),
        ],
        {
          x: 0.88,
          y: y + 0.1,
          w: leftW - 0.42,
          h: itemH - 0.2,
          fontFace: theme.pptxFont,
          valign: "middle",
        }
      );
    });

    const imgX = 7.05;
    const imgW = 5.63;
    const imgH = 4.65;

    if (slide.imageUrl) {
      const isDataUrl = slide.imageUrl.startsWith("data:");
      s.addImage({
        ...(isDataUrl ? { data: slide.imageUrl } : { path: slide.imageUrl }),
        x: imgX,
        y: bodyY,
        w: imgW,
        h: imgH,
        sizing: { type: "contain", w: imgW, h: imgH },
      });
    } else {
      s.addShape("roundRect", {
        x: imgX,
        y: bodyY,
        w: imgW,
        h: imgH,
        rectRadius: 0.1,
        fill: { color: hex(theme.surfaceAlt) },
        line: { color: hex(theme.border), width: 1, dashType: "dash" },
      });
      s.addText(slide.imagePrompt || "视觉配图区域（可在编辑面板生成 AI 配图）", {
        x: imgX + 0.4,
        y: bodyY + 1.5,
        w: imgW - 0.8,
        h: 1.6,
        fontFace: theme.pptxFont,
        fontSize: 12,
        color: hex(theme.textMuted),
        align: "center",
        valign: "middle",
      });
    }
  }
}

export function buildPptxInstance(deck: Deck): PptxGenJS {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in (16:9)
  pptx.author = "SlideForge AI PPT Studio";
  pptx.title = deck.title;
  pptx.subject = deck.topic;

  const theme = SLIDE_THEMES[deck.themeId] ?? SLIDE_THEMES["swiss-editorial"];
  deck.slides.forEach((slide, idx) => {
    renderSlideToPptx(pptx, slide, theme, idx, deck.slides.length);
  });

  return pptx;
}

export async function exportDeckToPptx(deck: Deck): Promise<string> {
  const pptx = buildPptxInstance(deck);
  const filename = `${sanitizeFilename(deck.title)}.pptx`;
  await pptx.writeFile({ fileName: filename });
  return filename;
}
