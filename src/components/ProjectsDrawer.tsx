import React from "react";
import { FilePlus2, Layers, Trash2, X } from "lucide-react";
import type { DeckSummary } from "../types/deck";
import { SLIDE_THEMES } from "../lib/themes";

interface ProjectsDrawerProps {
  decks: DeckSummary[];
  currentDeckId: string;
  onSelectDeck: (id: string) => void;
  onCreateNew: () => void;
  onLoadSample: () => void;
  onDeleteDeck: (id: string) => void;
  onClose: () => void;
}

export const ProjectsDrawer: React.FC<ProjectsDrawerProps> = ({
  decks,
  currentDeckId,
  onSelectDeck,
  onCreateNew,
  onLoadSample,
  onDeleteDeck,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-[1px]">
      <div
        className="flex h-full w-80 max-w-[85vw] flex-col shadow-2xl"
        style={{
          backgroundColor: "var(--bg-panel)",
          borderRight: "1px solid var(--border)",
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4" style={{ color: "var(--accent)" }} />
            <span className="text-sm font-bold">我的演示文稿</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1"
            style={{ color: "var(--text-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 p-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <button
            type="button"
            onClick={() => {
              onCreateNew();
              onClose();
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>新建文稿</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadSample();
              onClose();
            }}
            className="rounded-lg px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          >
            示例模板
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {decks.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              暂无已保存的云端文稿
            </div>
          ) : (
            decks.map((item) => {
              const active = item.id === currentDeckId;
              const theme = SLIDE_THEMES[item.themeId] ?? SLIDE_THEMES["swiss-editorial"];
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    onSelectDeck(item.id);
                    onClose();
                  }}
                  className="group flex cursor-pointer items-center justify-between gap-2 rounded-xl p-3 transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-soft)" : "var(--bg-subtle)",
                    border: active
                      ? "1.5px solid var(--accent)"
                      : "1px solid var(--border)",
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: theme.accent }}
                      />
                      <span className="truncate text-xs font-semibold">{item.title}</span>
                    </div>
                    <div className="mt-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {item.slideCount} 页 · {new Date(item.updatedAt).toLocaleDateString()}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDeck(item.id);
                    }}
                    className="rounded p-1 opacity-0 transition-opacity group-hover:opacity-100"
                    style={{ color: "var(--danger)" }}
                    title="删除文稿"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
      <div className="flex-1" onClick={onClose} />
    </div>
  );
};
