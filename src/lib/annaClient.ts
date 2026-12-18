import type { Deck, DeckSummary, LlmModelOption } from "../types/deck";

const STORAGE_INDEX_KEY = "slideforge:index:v1";
const STORAGE_DECK_PREFIX = "slideforge:deck:";
const LOCAL_STORAGE_PREFIX = "slideforge_local:";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyAnnaRuntime = any;

export interface AnnaConnectionInfo {
  connected: boolean;
  mode: "anna" | "standalone";
  theme: "light" | "dark";
}

export interface StreamCallbacks {
  onToken?: (accumulatedText: string, delta: string) => void;
}

export interface SharePublishResult {
  pubId: string;
  url: string;
  version: number;
}

class AnnaClient {
  private runtime: AnyAnnaRuntime | null = null;
  private connected = false;
  private themeListeners = new Set<(theme: "light" | "dark") => void>();
  private currentTheme: "light" | "dark" = "light";

  async connect(): Promise<AnnaConnectionInfo> {
    if (this.connected && this.runtime) {
      return { connected: true, mode: "anna", theme: this.currentTheme };
    }

    try {
      const sdkPath = "/static/anna-apps/_sdk/latest/index.js";
      const mod = await import(/* @vite-ignore */ sdkPath);
      const AnnaAppRuntime = mod?.AnnaAppRuntime;
      if (!AnnaAppRuntime) {
        throw new Error("AnnaAppRuntime missing from SDK");
      }

      const rt = await AnnaAppRuntime.connect();
      this.runtime = rt;
      this.connected = true;

      try {
        await rt.window.set_title({ title: "SlideForge — AI PPT Studio" });
      } catch {
        // Non-fatal in mock/headless harnesses
      }

      if (typeof rt.onThemeChange === "function") {
        rt.onThemeChange((payload: { theme?: string }) => {
          const next = payload?.theme === "dark" ? "dark" : "light";
          this.currentTheme = next;
          this.themeListeners.forEach((fn) => fn(next));
        });
      }

      return { connected: true, mode: "anna", theme: this.currentTheme };
    } catch {
      this.runtime = null;
      this.connected = false;
      return { connected: false, mode: "standalone", theme: this.currentTheme };
    }
  }

  isConnected(): boolean {
    return this.connected && this.runtime !== null;
  }

  onThemeChange(fn: (theme: "light" | "dark") => void): () => void {
    this.themeListeners.add(fn);
    return () => this.themeListeners.delete(fn);
  }

  async setWindowTitle(title: string): Promise<void> {
    if (!this.runtime) return;
    try {
      await this.runtime.window.set_title({ title });
    } catch {
      // Ignore outside host window
    }
  }

  /**
   * Fetch available LLM models via free `anna.llm.catalog()` and rank by
   * cost-effectiveness (lowest costMultiplier first) to conserve user credits.
   */
  async listModels(): Promise<LlmModelOption[]> {
    const fallback: LlmModelOption[] = [
      {
        id: "auto-economy",
        label: "自动推荐（低倍率优先）",
        costMultiplier: 1,
        recommended: true,
      },
    ];

    if (!this.runtime) return fallback;

    try {
      const res = await this.runtime.llm.catalog({ serviceType: "text" });
      const rawModels = Array.isArray(res)
        ? res
        : Array.isArray(res?.models)
          ? res.models
          : Array.isArray(res?.items)
            ? res.items
            : [];

      const parsed: LlmModelOption[] = rawModels
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((m: any): LlmModelOption | null => {
          const id = String(m?.modelName ?? m?.id ?? m?.model ?? m?.name ?? "").trim();
          if (!id || /image/i.test(id)) return null;
          const multiplier = Number(
            m?.pricing?.costMultiplier ??
              m?.costMultiplier ??
              m?.cost_multiplier ??
              m?.multiplier ??
              1
          );
          return {
            id,
            label: String(m?.displayName ?? m?.display_name ?? m?.label ?? id),
            provider: m?.provider ? String(m.provider) : undefined,
            costMultiplier: Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1,
            supportsVision: Boolean(m?.supportsVision ?? m?.supports_vision),
            maxOutputTokens: Number(m?.maxOutputTokens ?? m?.max_output_tokens ?? 8192) || 8192,
          };
        })
        .filter((x: LlmModelOption | null): x is LlmModelOption => x !== null);

      if (parsed.length === 0) return fallback;

      // Prefer reliable, economical models (e.g. qwen / deepseek / gemini flash) first
      const preferredRe = /^(qwen|deepseek|google\/gemini|openai\/gpt-4o-mini|openai\/gpt-5-mini)/i;
      const deprioritizedRe = /mimo-v2\.5$/i;

      parsed.sort((a, b) => {
        const aBad = deprioritizedRe.test(a.id) ? 1 : 0;
        const bBad = deprioritizedRe.test(b.id) ? 1 : 0;
        if (aBad !== bBad) return aBad - bBad;

        const aPref = preferredRe.test(a.id) && a.costMultiplier <= 4 ? 0 : 1;
        const bPref = preferredRe.test(b.id) && b.costMultiplier <= 4 ? 0 : 1;
        if (aPref !== bPref) return aPref - bPref;

        return a.costMultiplier - b.costMultiplier;
      });
      parsed[0].recommended = true;
      return parsed;
    } catch {
      return fallback;
    }
  }

  /**
   * Stream LLM text response via `anna.llm.stream()`, falling back to `complete()`.
   */
  async streamCompletion(
    params: {
      systemPrompt: string;
      userMessage: string;
      modelId?: string;
      maxTokens?: number;
      temperature?: number;
    },
    callbacks?: StreamCallbacks
  ): Promise<{ text: string; model?: string; usage?: unknown }> {
    if (!this.runtime) {
      throw new Error(
        "当前未连接到 Anna 宿主环境，无法调用平台 AI。请在 Anna 平台或 `anna-app dev` 中打开本应用。"
      );
    }

    const req: Record<string, unknown> = {
      systemPrompt: params.systemPrompt,
      messages: [
        {
          role: "user",
          content: { type: "text", text: params.userMessage },
        },
      ],
      maxTokens: params.maxTokens ?? 4096,
      temperature: params.temperature ?? 0.5,
    };

    if (params.modelId && params.modelId !== "auto-economy") {
      req.modelPreferences = {
        hints: [{ name: params.modelId }],
        costPriority: 0.7,
        speedPriority: 0.5,
        intelligencePriority: 0.6,
      };
    } else {
      req.modelPreferences = {
        costPriority: 0.9,
        speedPriority: 0.6,
        intelligencePriority: 0.6,
      };
    }

    // Prefer streaming for responsive live rendering
    if (typeof this.runtime.llm.stream === "function") {
      let accumulated = "";
      let finalModel: string | undefined;
      let finalUsage: unknown;

      try {
        const stream = this.runtime.llm.stream(req);
        for await (const ev of stream) {
          if (!ev || typeof ev !== "object") continue;
          if (ev.event === "model_token" && typeof ev.text === "string") {
            accumulated += ev.text;
            callbacks?.onToken?.(accumulated, ev.text);
          } else if (ev.event === "complete") {
            const text =
              (ev.content && typeof ev.content.text === "string" && ev.content.text) ||
              accumulated;
            finalModel = ev.model;
            finalUsage = ev.usage;
            return { text, model: finalModel, usage: finalUsage };
          } else if (ev.event === "error") {
            throw this.formatHostError(ev);
          }
        }
        if (accumulated.trim()) {
          return { text: accumulated, model: finalModel, usage: finalUsage };
        }
      } catch (err) {
        // Do not retry the same model via complete() on quota, permission, or upstream provider errors
        const code = String((err as { code?: string })?.code ?? "");
        if (
          code &&
          ["quota_exceeded", "rate_limited", "permission_denied", "APP_PROVIDER_ERROR"].includes(
            code
          )
        ) {
          throw this.formatHostError(err);
        }
        if (err instanceof Error && /no longer available|404|provider|quota|额度/i.test(err.message)) {
          throw err;
        }
        if (accumulated.trim()) {
          return { text: accumulated, model: finalModel, usage: finalUsage };
        }
      }
    }

    // Fallback to single-shot complete()
    try {
      const res = await this.runtime.llm.complete(req);
      const text =
        (res?.content && typeof res.content.text === "string" && res.content.text) ||
        (typeof res?.text === "string" ? res.text : "");
      callbacks?.onToken?.(text, text);
      return { text, model: res?.model, usage: res?.usage };
    } catch (err) {
      throw this.formatHostError(err);
    }
  }

  /**
   * Generate a single slide illustration on demand via `anna.image.generate()`.
   */
  async generateImage(prompt: string): Promise<string> {
    if (!this.runtime) {
      throw new Error("当前为独立预览模式，请在 Anna 平台中使用 AI 配图。");
    }

    try {
      const res = await this.runtime.image.generate({
        prompt,
        n: 1,
        aspectRatio: "16:9",
      });

      const first = Array.isArray(res?.images)
        ? res.images[0]
        : Array.isArray(res?.data)
          ? res.data[0]
          : res;

      const url = first?.url ?? first?.image_url ?? first?.data_url ?? res?.url;
      if (typeof url === "string" && url.trim()) {
        return url.trim();
      }
      if (typeof first?.b64_json === "string") {
        return `data:image/png;base64,${first.b64_json}`;
      }
      throw new Error("未从平台生图接口获取到有效图片地址");
    } catch (err) {
      throw this.formatHostError(err);
    }
  }

  /**
   * Persist deck index & individual deck objects in Anna APS Storage (or localStorage fallback).
   */
  async listDecks(): Promise<DeckSummary[]> {
    const raw = await this.storageGet<DeckSummary[]>(STORAGE_INDEX_KEY);
    if (!Array.isArray(raw)) return [];
    return raw.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async loadDeck(id: string): Promise<Deck | null> {
    const deck = await this.storageGet<Deck>(`${STORAGE_DECK_PREFIX}${id}`);
    return deck && Array.isArray(deck.slides) ? deck : null;
  }

  async saveDeck(deck: Deck): Promise<void> {
    // Strip overly large inline base64 images if total payload approaches 240KB APS KV limit
    let payload: Deck = deck;
    const encodedSize = new TextEncoder().encode(JSON.stringify(payload)).length;
    if (encodedSize > 230_000) {
      payload = {
        ...deck,
        slides: deck.slides.map((s) =>
          s.imageUrl && s.imageUrl.startsWith("data:") && s.imageUrl.length > 32_000
            ? { ...s, imageUrl: undefined }
            : s
        ),
      };
    }

    await this.storageSet(`${STORAGE_DECK_PREFIX}${deck.id}`, payload);

    const existing = await this.listDecks();
    const summary: DeckSummary = {
      id: deck.id,
      title: deck.title,
      slideCount: deck.slides.length,
      themeId: deck.themeId,
      updatedAt: deck.updatedAt,
      shareUrl: deck.shareUrl,
    };
    const nextIndex = [summary, ...existing.filter((d) => d.id !== deck.id)].slice(0, 30);
    await this.storageSet(STORAGE_INDEX_KEY, nextIndex);
  }

  async deleteDeck(id: string): Promise<void> {
    await this.storageDelete(`${STORAGE_DECK_PREFIX}${id}`);
    const existing = await this.listDecks();
    await this.storageSet(
      STORAGE_INDEX_KEY,
      existing.filter((d) => d.id !== id)
    );
  }

  /**
   * Publish a standalone HTML deck via Anna APS `files.*` + `share.publish`.
   */
  async publishPublicDeck(params: {
    deckId: string;
    title: string;
    html: string;
    existingPubId?: string;
  }): Promise<SharePublishResult> {
    if (!this.runtime) {
      throw new Error("公网分享链接需要运行在 Anna 平台内（当前可先导出本地 HTML 或 PPTX）。");
    }

    const bytes = new TextEncoder().encode(params.html);
    const filePath = `shares/${params.deckId}/index.html`;

    try {
      const initRes = await this.runtime.files.upload_init({
        path: filePath,
        content_type: "text/html; charset=utf-8",
        size: bytes.byteLength,
      });

      const putUrl: string | undefined = initRes?.put_url ?? initRes?.upload_url ?? initRes?.url;
      if (!putUrl) {
        throw new Error("files.upload_init 未返回上传地址");
      }

      const putHeaders: Record<string, string> = {
        "Content-Type": "text/html; charset=utf-8",
        ...(initRes?.headers || {}),
      };

      const uploadResp = await fetch(putUrl, {
        method: "PUT",
        headers: putHeaders,
        body: bytes,
      });

      if (!uploadResp.ok) {
        throw new Error(`上传分享文件失败 (HTTP ${uploadResp.status})`);
      }

      const etag =
        uploadResp.headers.get("etag") ||
        uploadResp.headers.get("ETag") ||
        initRes?.etag ||
        "";

      await this.runtime.files.upload_finalize({
        path: filePath,
        etag: etag.replace(/^"|"$/g, ""),
        size_bytes: bytes.byteLength,
      });

      const publishArgs: Record<string, unknown> = {
        paths: [filePath],
        entry: filePath,
        title: params.title.slice(0, 120) || "SlideForge Presentation",
        description: "Created with SlideForge AI PPT Studio on Anna",
      };
      if (params.existingPubId) {
        publishArgs.pub_id = params.existingPubId;
      }

      const pubRes = await this.runtime.share.publish(publishArgs);
      return {
        pubId: String(pubRes?.pub_id ?? ""),
        url: String(pubRes?.url ?? ""),
        version: Number(pubRes?.version ?? 1),
      };
    } catch (err) {
      throw this.formatHostError(err);
    }
  }

  private async storageGet<T>(key: string): Promise<T | null> {
    if (this.runtime) {
      try {
        const res = await this.runtime.storage.get({ key });
        const val = res && typeof res === "object" && "value" in res ? res.value : res;
        return (val ?? null) as T | null;
      } catch {
        return null;
      }
    }
    try {
      const raw = localStorage.getItem(`${LOCAL_STORAGE_PREFIX}${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private async storageSet(key: string, value: unknown): Promise<void> {
    if (this.runtime) {
      await this.runtime.storage.set({ key, value });
      return;
    }
    try {
      localStorage.setItem(`${LOCAL_STORAGE_PREFIX}${key}`, JSON.stringify(value));
    } catch {
      // Ignore quota exceeded in localStorage
    }
  }

  private async storageDelete(key: string): Promise<void> {
    if (this.runtime) {
      try {
        await this.runtime.storage.delete({ key });
      } catch {
        // Ignore missing key
      }
      return;
    }
    try {
      localStorage.removeItem(`${LOCAL_STORAGE_PREFIX}${key}`);
    } catch {
      // Ignore
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private formatHostError(err: any): Error {
    const code = String(err?.code ?? "");
    const message = String(err?.message ?? err ?? "未知错误");
    if (code === "quota_exceeded" || /quota|429|credit/i.test(message)) {
      return new Error("当前账户 Anna 额度不足或触发限流，请切换更低倍率模型或稍后重试。");
    }
    if (code === "permission_denied") {
      return new Error(`权限不足：${message}`);
    }
    if (code === "timeout" || /timeout/i.test(message)) {
      return new Error("请求超时，请减少页数或稍后重试。");
    }
    if (code === "APP_PROVIDER_ERROR" || /no longer available|ModelNotFoundError/i.test(message)) {
      return new Error("当前所选模型在上游暂时不可用，请在左侧切换其他模型（如 Qwen3.8 Flash）后重试。");
    }
    return new Error(message);
  }
}

export const annaClient = new AnnaClient();
