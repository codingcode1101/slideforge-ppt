import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import type {
  Deck,
  DeckSummary,
  GenerationConfig,
  LlmModelOption,
  OutlineItem,
  Slide,
  ThemeId,
} from "./types/deck";
import { annaClient } from "./lib/annaClient";
import { createSampleDeck } from "./lib/sampleDeck";
import { buildDeckPrompt, buildOutlinePrompt, buildRefineSlidePrompt } from "./lib/prompts";
import {
  extractPartialSlidesFromStream,
  makeId,
  normalizeOutline,
  normalizeSlide,
  parseJsonSafely,
} from "./lib/parser";
import { exportDeckToPptx } from "./lib/pptxExporter";
import { buildShareableHtml } from "./lib/shareHtmlBuilder";
import { TopBar } from "./components/TopBar";
import { PlanView } from "./components/PlanView";
import { StudioView } from "./components/StudioView";
import { PresentModal } from "./components/PresentModal";
import { ShareModal } from "./components/ShareModal";
import { ProjectsDrawer } from "./components/ProjectsDrawer";

interface ToastMessage {
  type: "error" | "success";
  text: string;
}

export const App: React.FC = () => {
  const [deck, setDeck] = useState<Deck>(() => createSampleDeck());
  const [deckList, setDeckList] = useState<DeckSummary[]>([]);
  const [activeTab, setActiveTab] = useState<"plan" | "studio">("studio");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [connectedMode, setConnectedMode] = useState<"anna" | "standalone">("standalone");
  const [uiTheme, setUiTheme] = useState<"light" | "dark">("light");
  const [models, setModels] = useState<LlmModelOption[]>([
    {
      id: "auto-economy",
      label: "自动推荐（低倍率优先）",
      costMultiplier: 1,
      recommended: true,
    },
  ]);

  const [config, setConfig] = useState<GenerationConfig>({
    topic: "AI Agent 工程化落地实践",
    sourceNotes: "",
    audience: "tech-talk",
    slideCount: 7,
    language: "zh-CN",
    themeId: "swiss-editorial",
    modelId: "auto-economy",
  });

  const [outline, setOutline] = useState<OutlineItem[]>(() =>
    createSampleDeck().slides.map((s) => ({
      id: makeId("out"),
      title: s.title,
      layout: s.layout,
      summary: s.subtitle || "",
    }))
  );

  const [generatingOutline, setGeneratingOutline] = useState(false);
  const [generatingDeck, setGeneratingDeck] = useState(false);
  const [refining, setRefining] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [publishingShare, setPublishingShare] = useState(false);
  const [streamStatus, setStreamStatus] = useState("");
  const [savingState, setSavingState] = useState<"saved" | "saving" | "idle">("idle");

  const [showPresent, setShowPresent] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);

  const notify = useCallback((type: "error" | "success", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply UI dark/light theme attribute
  useEffect(() => {
    document.documentElement.dataset.theme = uiTheme;
  }, [uiTheme]);

  // Connect to Anna Host SDK, fetch model catalog, and restore saved decks
  useEffect(() => {
    let active = true;
    const unsubTheme = annaClient.onThemeChange((next) => {
      if (active) setUiTheme(next);
    });

    (async () => {
      const info = await annaClient.connect();
      if (!active) return;
      setConnectedMode(info.mode);
      setUiTheme(info.theme);

      const catalog = await annaClient.listModels();
      if (!active) return;
      setModels(catalog);
      if (catalog[0]) {
        setConfig((prev) => ({ ...prev, modelId: catalog[0].id }));
      }

      const savedList = await annaClient.listDecks();
      if (!active) return;
      setDeckList(savedList);

      if (savedList.length > 0) {
        const latest = await annaClient.loadDeck(savedList[0].id);
        if (active && latest) {
          setDeck(latest);
          setConfig((prev) => ({
            ...prev,
            topic: latest.topic || latest.title,
            audience: latest.audience,
            language: latest.language,
            themeId: latest.themeId,
          }));
          setOutline(
            latest.slides.map((s) => ({
              id: makeId("out"),
              title: s.title,
              layout: s.layout,
              summary: s.subtitle || "",
            }))
          );
        }
      }
      hydratedRef.current = true;
    })();

    return () => {
      active = false;
      unsubTheme();
    };
  }, []);

  // Auto-save deck changes with debounce
  useEffect(() => {
    if (!hydratedRef.current) return;
    setSavingState("saving");
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);

    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await annaClient.saveDeck(deck);
        const list = await annaClient.listDecks();
        setDeckList(list);
        setSavingState("saved");
      } catch {
        setSavingState("idle");
      }
    }, 800);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [deck]);

  const updateDeck = useCallback((updater: (prev: Deck) => Deck) => {
    setDeck((prev) => ({
      ...updater(prev),
      updatedAt: Date.now(),
    }));
  }, []);

  const handleGenerateOutline = async () => {
    if (!config.topic.trim()) return;
    setGeneratingOutline(true);
    setStreamStatus("正在调用 Anna AI 规划结构化大纲…");

    try {
      const { systemPrompt, userMessage } = buildOutlinePrompt({
        topic: config.topic.trim(),
        sourceNotes: config.sourceNotes,
        audience: config.audience,
        slideCount: config.slideCount,
        language: config.language,
      });

      const res = await annaClient.streamCompletion(
        {
          systemPrompt,
          userMessage,
          modelId: config.modelId,
          maxTokens: 1600,
          temperature: 0.4,
        },
        {
          onToken: (acc) => {
            setStreamStatus(`正在生成大纲…（已接收 ${acc.length} 字符）`);
          },
        }
      );

      const parsed = parseJsonSafely(res.text);
      const { title, items } = normalizeOutline(parsed);
      if (items.length === 0) {
        throw new Error("模型返回的大纲为空，请重试或换一个模型。");
      }

      setOutline(items);
      if (title) {
        updateDeck((prev) => ({ ...prev, title, topic: config.topic.trim() }));
      }
      setStreamStatus(`大纲规划完成，共 ${items.length} 页。可调整顺序或版式后点击生成幻灯片。`);
      notify("success", `已生成 ${items.length} 页结构化大纲`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "大纲生成失败";
      setStreamStatus("");
      notify("error", msg);
    } finally {
      setGeneratingOutline(false);
    }
  };

  const handleGenerateDeck = async () => {
    if (outline.length === 0) return;
    setGeneratingDeck(true);
    setActiveTab("studio");
    setStreamStatus("正在流式生成幻灯片内容，完成后将逐页呈现在画布上…");

    const newDeckId = makeId("deck");
    const now = Date.now();
    let streamedCount = 0;

    try {
      const { systemPrompt, userMessage } = buildDeckPrompt({
        title: deck.title || config.topic.trim(),
        topic: config.topic.trim() || deck.title,
        sourceNotes: config.sourceNotes,
        audience: config.audience,
        language: config.language,
        outline,
      });

      const res = await annaClient.streamCompletion(
        {
          systemPrompt,
          userMessage,
          modelId: config.modelId,
          maxTokens: 5600,
          temperature: 0.45,
        },
        {
          onToken: (acc) => {
            const partialSlides = extractPartialSlidesFromStream(acc);
            if (partialSlides.length > streamedCount) {
              streamedCount = partialSlides.length;
              setStreamStatus(
                `流式生成中：已渲染 ${partialSlides.length} / ${outline.length} 页…`
              );
              setDeck({
                id: newDeckId,
                title: config.topic.trim() || deck.title,
                topic: config.topic.trim(),
                audience: config.audience,
                language: config.language,
                themeId: config.themeId,
                slides: partialSlides,
                createdAt: now,
                updatedAt: Date.now(),
              });
              setSelectedIndex(partialSlides.length - 1);
            }
          },
        }
      );

      const parsed = parseJsonSafely<{ title?: string; slides?: unknown[] }>(res.text);
      const rawSlides = Array.isArray(parsed?.slides)
        ? parsed.slides
        : Array.isArray(parsed)
          ? (parsed as unknown[])
          : [];

      const finalSlides = rawSlides.map((s, idx) => normalizeSlide(s, idx));
      if (finalSlides.length === 0) {
        throw new Error("未能从模型输出中解析出有效幻灯片，请重试。");
      }

      const finalTitle =
        (typeof parsed?.title === "string" && parsed.title.trim()) ||
        config.topic.trim() ||
        "未命名演示文稿";

      setDeck({
        id: newDeckId,
        title: finalTitle,
        topic: config.topic.trim() || finalTitle,
        audience: config.audience,
        language: config.language,
        themeId: config.themeId,
        slides: finalSlides,
        createdAt: now,
        updatedAt: Date.now(),
      });
      setSelectedIndex(0);
      setStreamStatus("");
      await annaClient.setWindowTitle(`SlideForge — ${finalTitle}`);
      notify("success", `成功生成 ${finalSlides.length} 页幻灯片`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "幻灯片生成失败";
      setStreamStatus("");
      notify("error", msg);
    } finally {
      setGeneratingDeck(false);
    }
  };

  const handleRefineSlide = async (index: number, instruction: string) => {
    const target = deck.slides[index];
    if (!target) return;
    setRefining(true);

    try {
      const { systemPrompt, userMessage } = buildRefineSlidePrompt({
        deckTitle: deck.title,
        slide: target,
        instruction,
        language: deck.language,
      });

      const res = await annaClient.streamCompletion({
        systemPrompt,
        userMessage,
        modelId: config.modelId,
        maxTokens: 1400,
        temperature: 0.4,
      });

      const parsed = parseJsonSafely<Record<string, unknown>>(res.text);
      const refined = normalizeSlide(parsed, index, target.id);
      // Preserve existing image unless explicitly replaced
      if (!refined.imageUrl && target.imageUrl) {
        refined.imageUrl = target.imageUrl;
      }

      updateDeck((prev) => ({
        ...prev,
        slides: prev.slides.map((s, i) => (i === index ? refined : s)),
      }));
      notify("success", `第 ${index + 1} 页已完成 AI 精修`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "单页精修失败");
    } finally {
      setRefining(false);
    }
  };

  const handleGenerateSlideImage = async (index: number, prompt: string) => {
    setGeneratingImage(true);
    try {
      const url = await annaClient.generateImage(prompt);
      updateDeck((prev) => ({
        ...prev,
        slides: prev.slides.map((s, i) => (i === index ? { ...s, imageUrl: url } : s)),
      }));
      notify("success", "已为当前页生成 AI 配图");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "AI 生图失败");
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleExportPptx = async () => {
    setExporting(true);
    try {
      const filename = await exportDeckToPptx(deck);
      notify("success", `已导出原生可编辑 PPTX：${filename}`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "导出 PPTX 失败");
    } finally {
      setExporting(false);
    }
  };

  const handlePublishShare = async () => {
    setPublishingShare(true);
    try {
      const html = buildShareableHtml(deck);
      const res = await annaClient.publishPublicDeck({
        deckId: deck.id,
        title: deck.title,
        html,
        existingPubId: deck.sharePubId,
      });
      updateDeck((prev) => ({
        ...prev,
        shareUrl: res.url,
        sharePubId: res.pubId,
      }));
      notify("success", `已发布在线分享链接（v${res.version}）`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "公网分享发布失败");
    } finally {
      setPublishingShare(false);
    }
  };

  const handleCreateNew = () => {
    const now = Date.now();
    const fresh: Deck = {
      id: makeId("deck"),
      title: "未命名演示文稿",
      topic: "",
      audience: config.audience,
      language: config.language,
      themeId: config.themeId,
      createdAt: now,
      updatedAt: now,
      slides: [
        {
          id: makeId("slide"),
          layout: "cover",
          title: "未命名演示文稿",
          subtitle: "前往「规划大纲」输入主题，一键生成完整幻灯片",
          author: "SlideForge",
        },
      ],
    };
    setDeck(fresh);
    setOutline([]);
    setSelectedIndex(0);
    setConfig((prev) => ({ ...prev, topic: "", sourceNotes: "" }));
    setActiveTab("plan");
  };

  const handleSelectProject = async (id: string) => {
    const loaded = await annaClient.loadDeck(id);
    if (!loaded) return;
    setDeck(loaded);
    setSelectedIndex(0);
    setConfig((prev) => ({
      ...prev,
      topic: loaded.topic || loaded.title,
      audience: loaded.audience,
      language: loaded.language,
      themeId: loaded.themeId,
    }));
    setOutline(
      loaded.slides.map((s) => ({
        id: makeId("out"),
        title: s.title,
        layout: s.layout,
        summary: s.subtitle || "",
      }))
    );
    setActiveTab("studio");
  };

  const handleDeleteProject = async (id: string) => {
    await annaClient.deleteDeck(id);
    const list = await annaClient.listDecks();
    setDeckList(list);
    if (id === deck.id) {
      if (list[0]) {
        await handleSelectProject(list[0].id);
      } else {
        setDeck(createSampleDeck());
      }
    }
  };

  const selectedModel = models.find((m) => m.id === config.modelId) ?? models[0];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <TopBar
        title={deck.title}
        onTitleChange={(title) => updateDeck((prev) => ({ ...prev, title }))}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenProjects={() => setShowProjects(true)}
        onPresent={() => setShowPresent(true)}
        onShare={() => setShowShare(true)}
        onExportPptx={handleExportPptx}
        exporting={exporting}
        savingState={savingState}
        selectedModel={selectedModel}
        connectedMode={connectedMode}
        uiTheme={uiTheme}
        onToggleUiTheme={() => setUiTheme((t) => (t === "dark" ? "light" : "dark"))}
      />

      {activeTab === "plan" ? (
        <PlanView
          config={config}
          onConfigChange={(patch) => {
            setConfig((prev) => ({ ...prev, ...patch }));
            if (patch.themeId) {
              updateDeck((prev) => ({ ...prev, themeId: patch.themeId as ThemeId }));
            }
          }}
          models={models}
          outline={outline}
          onOutlineChange={setOutline}
          onGenerateOutline={handleGenerateOutline}
          onGenerateDeck={handleGenerateDeck}
          generatingOutline={generatingOutline}
          generatingDeck={generatingDeck}
          streamStatus={streamStatus}
          connectedMode={connectedMode}
        />
      ) : (
        <StudioView
          deck={deck}
          selectedIndex={selectedIndex}
          onSelectIndex={setSelectedIndex}
          onUpdateSlide={(idx, nextSlide: Slide) =>
            updateDeck((prev) => ({
              ...prev,
              slides: prev.slides.map((s, i) => (i === idx ? nextSlide : s)),
            }))
          }
          onChangeSlides={(nextSlides, nextIdx) => {
            updateDeck((prev) => ({ ...prev, slides: nextSlides }));
            if (typeof nextIdx === "number") setSelectedIndex(nextIdx);
          }}
          onChangeTheme={(themeId) => {
            setConfig((prev) => ({ ...prev, themeId }));
            updateDeck((prev) => ({ ...prev, themeId }));
          }}
          onRefineSlide={handleRefineSlide}
          onGenerateSlideImage={handleGenerateSlideImage}
          refining={refining}
          generatingImage={generatingImage}
          generatingDeck={generatingDeck}
          streamStatus={streamStatus}
        />
      )}

      {showPresent && (
        <PresentModal
          deck={deck}
          initialIndex={selectedIndex}
          onClose={() => setShowPresent(false)}
        />
      )}

      {showShare && (
        <ShareModal
          deck={deck}
          connectedMode={connectedMode}
          publishing={publishingShare}
          onPublishShare={handlePublishShare}
          onClose={() => setShowShare(false)}
        />
      )}

      {showProjects && (
        <ProjectsDrawer
          decks={deckList}
          currentDeckId={deck.id}
          onSelectDeck={handleSelectProject}
          onCreateNew={handleCreateNew}
          onLoadSample={() => {
            const sample = createSampleDeck();
            setDeck(sample);
            setSelectedIndex(0);
            setActiveTab("studio");
          }}
          onDeleteDeck={handleDeleteProject}
          onClose={() => setShowProjects(false)}
        />
      )}

      {toast && (
        <div
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium shadow-lg"
          style={{
            backgroundColor:
              toast.type === "error" ? "var(--danger-soft)" : "var(--success-soft)",
            color: toast.type === "error" ? "var(--danger)" : "var(--success)",
            border: "1px solid var(--border)",
          }}
        >
          {toast.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
