import { describe, expect, it } from "vitest";
import {
  extractJsonString,
  extractPartialSlidesFromStream,
  normalizeOutline,
  normalizeSlide,
  parseJsonSafely,
} from "./parser";
import { createSampleDeck } from "./sampleDeck";
import { buildShareableHtml } from "./shareHtmlBuilder";
import { buildPptxInstance } from "./pptxExporter";

describe("SlideForge parser & streaming resilience", () => {
  it("extracts JSON from markdown fences and think tags", () => {
    const raw = `<think>planning outline</think>\n\`\`\`json\n{"title":"Demo","outline":[{"title":"封面","layout":"cover","summary":"开场"}]}\n\`\`\``;
    const parsed = parseJsonSafely<{ title: string; outline: unknown[] }>(raw);
    expect(parsed.title).toBe("Demo");
    const norm = normalizeOutline(parsed);
    expect(norm.items).toHaveLength(1);
    expect(norm.items[0].layout).toBe("cover");
  });

  it("repairs trailing commas in LLM JSON output", () => {
    const raw = `Here is the slide: {"layout": "metrics", "title": "KPI", "metrics": [{"value": "99%", "label": "SLA", "caption": "ok",},]}`;
    const parsed = parseJsonSafely<Record<string, unknown>>(raw);
    const slide = normalizeSlide(parsed, 1);
    expect(slide.layout).toBe("metrics");
    expect(slide.metrics?.[0].value).toBe("99%");
  });

  it("extracts complete slides incrementally from partial streaming JSON", () => {
    const partial = `{
      "title": "Test Deck",
      "slides": [
        {"layout": "cover", "title": "Slide 1", "subtitle": "Sub 1"},
        {"layout": "bullets", "title": "Slide 2", "bullets": [{"heading": "A", "detail": "B"}]},
        {"layout": "metrics", "title": "Incomplete Slide 3"`;
    const slides = extractPartialSlidesFromStream(partial);
    expect(slides).toHaveLength(2);
    expect(slides[0].layout).toBe("cover");
    expect(slides[1].bullets?.[0].heading).toBe("A");
  });

  it("falls back gracefully for unknown layouts and missing fields", () => {
    const slide = normalizeSlide({ layout: "nonexistent", title: "Fallback" }, 2);
    expect(slide.layout).toBe("bullets");
    expect(slide.bullets && slide.bullets.length).toBeGreaterThan(0);
  });

  it("keeps extractJsonString clean on nested objects", () => {
    const extracted = extractJsonString('prefix {"a":{"b":[1,2]}} suffix');
    expect(extracted).toBe('{"a":{"b":[1,2]}}');
  });
});

describe("SlideForge exporters", () => {
  it("generates a self-contained HTML share document", () => {
    const deck = createSampleDeck();
    const html = buildShareableHtml(deck);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(deck.title);
    expect(html).toContain("DATA =");
  });

  it("builds a valid PptxGenJS presentation for all 8 slide layouts", async () => {
    const deck = createSampleDeck();
    const pptx = buildPptxInstance(deck);
    const output = (await pptx.write({ outputType: "uint8array" })) as Uint8Array;
    expect(output).toBeInstanceOf(Uint8Array);
    // ZIP/PPTX magic bytes PK\x03\x04
    expect(output[0]).toBe(0x50);
    expect(output[1]).toBe(0x4b);
    expect(output.byteLength).toBeGreaterThan(10_000);
  });
});
