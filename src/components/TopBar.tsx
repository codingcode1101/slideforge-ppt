import React from "react";
import {
  Download,
  FolderOpen,
  Layers,
  Play,
  Share2,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";
import type { LlmModelOption } from "../types/deck";

interface TopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  activeTab: "plan" | "studio";
  onTabChange: (tab: "plan" | "studio") => void;
  onOpenProjects: () => void;
  onPresent: () => void;
  onShare: () => void;
  onExportPptx: () => void;
  exporting: boolean;
  savingState: "saved" | "saving" | "idle";
  selectedModel?: LlmModelOption;
  connectedMode: "anna" | "standalone";
  uiTheme: "light" | "dark";
  onToggleUiTheme: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  activeTab,
  onTabChange,
  onOpenProjects,
  onPresent,
  onShare,
  onExportPptx,
  exporting,
  savingState,
  selectedModel,
  connectedMode,
  uiTheme,
  onToggleUiTheme,
}) => {
  return (
    <header
      className="flex h-12 shrink-0 items-center justify-between gap-3 px-3"
      style={{
        backgroundColor: "var(--bg-panel)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      {/* Left: Projects + Editable Title */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenProjects}
          className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors"
          style={{
            color: "var(--text-primary)",
            border: "1px solid var(--border)",
            backgroundColor: "var(--bg-subtle)",
          }}
          title="查看历史项目"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">项目</span>
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="演示文稿标题"
            className="w-36 truncate rounded px-2 py-1 text-sm font-semibold outline-none sm:w-52"
            style={{
              backgroundColor: "transparent",
              color: "var(--text-primary)",
            }}
          />
          <span className="hidden text-[11px] lg:inline" style={{ color: "var(--text-muted)" }}>
            {savingState === "saving"
              ? "保存中…"
              : savingState === "saved"
                ? "已云端保存"
                : ""}
          </span>
        </div>
      </div>

      {/* Center: Mode Switcher */}
      <div
        className="flex items-center rounded-lg p-0.5 text-xs font-medium"
        style={{
          backgroundColor: "var(--bg-subtle)",
          border: "1px solid var(--border)",
        }}
      >
        <button
          type="button"
          onClick={() => onTabChange("plan")}
          className="flex items-center gap-1.5 rounded-md px-3 py-1 transition-colors"
          style={
            activeTab === "plan"
              ? {
                  backgroundColor: "var(--bg-panel)",
                  color: "var(--text-primary)",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
                }
              : { color: "var(--text-secondary)" }
          }
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>规划大纲</span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange("studio")}
          className="flex items-center gap-1.5 rounded-md px-3 py-1 transition-colors"
          style={
            activeTab === "studio"
              ? {
                  backgroundColor: "var(--bg-panel)",
                  color: "var(--text-primary)",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
                }
              : { color: "var(--text-secondary)" }
          }
        >
          <Layers className="h-3.5 w-3.5" />
          <span>幻灯片工作台</span>
        </button>
      </div>

      {/* Right: Model info + Present + Share + Export */}
      <div className="flex items-center gap-1.5">
        <div
          className="hidden items-center gap-1.5 rounded-md px-2 py-1 text-[11px] xl:flex"
          style={{
            backgroundColor: "var(--bg-subtle)",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
          }}
          title={
            connectedMode === "anna"
              ? "已连接 Anna 平台 Host API，优先选择低倍率模型以节省额度"
              : "独立本地预览模式"
          }
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: connectedMode === "anna" ? "var(--success)" : "#f59e0b",
            }}
          />
          <span className="max-w-28 truncate">
            {selectedModel ? selectedModel.label : "自动模型"}
          </span>
          {selectedModel && (
            <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
              {selectedModel.costMultiplier}x
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleUiTheme}
          className="rounded-md p-1.5 transition-colors"
          style={{
            color: "var(--text-secondary)",
            border: "1px solid var(--border)",
            backgroundColor: "var(--bg-subtle)",
          }}
          title="切换工作台深浅主题"
        >
          {uiTheme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onPresent}
          className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            color: "var(--text-primary)",
            border: "1px solid var(--border)",
            backgroundColor: "var(--bg-subtle)",
          }}
        >
          <Play className="h-3.5 w-3.5" />
          <span className="hidden md:inline">演示</span>
        </button>

        <button
          type="button"
          onClick={onShare}
          className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            color: "var(--text-primary)",
            border: "1px solid var(--border)",
            backgroundColor: "var(--bg-subtle)",
          }}
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">分享</span>
        </button>

        <button
          type="button"
          onClick={onExportPptx}
          disabled={exporting}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-white transition-opacity disabled:opacity-60"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{exporting ? "导出中…" : "导出 PPTX"}</span>
        </button>
      </div>
    </header>
  );
};
