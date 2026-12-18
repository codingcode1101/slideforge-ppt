import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import type { Deck } from "../types/deck";
import { SlideRenderer } from "./SlideRenderer";

interface PresentModalProps {
  deck: Deck;
  initialIndex: number;
  onClose: () => void;
}

export const PresentModal: React.FC<PresentModalProps> = ({
  deck,
  initialIndex,
  onClose,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setIndex((i) => Math.min(deck.slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === "n") {
        setShowNotes((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deck.slides.length, onClose]);

  const current = deck.slides[index] ?? deck.slides[0];
  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b0e14] p-4 pb-20 text-white">
      <button
        type="button"
        onClick={onClose}
        className="fixed right-4 top-4 rounded-full bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
        title="退出演示 (Esc)"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="w-full max-w-[min(94vw,calc((100vh-110px)*16/9))] overflow-hidden rounded-xl shadow-2xl">
        <SlideRenderer
          slide={current}
          themeId={deck.themeId}
          pageNumber={index + 1}
          totalPages={deck.slides.length}
        />
      </div>

      {showNotes && (
        <div className="fixed bottom-16 left-1/2 w-[min(86vw,740px)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#141926]/95 px-4 py-3 text-xs leading-relaxed text-slate-200 shadow-xl backdrop-blur">
          <span className="font-semibold text-sky-400">演讲备注：</span>
          {current.notes || "本页暂无演讲备注"}
        </div>
      )}

      <div className="fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-[#141926]/90 px-4 py-1.5 text-xs backdrop-blur">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="rounded-full p-1 hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-14 text-center font-mono tabular-nums">
          {index + 1} / {deck.slides.length}
        </span>
        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(deck.slides.length - 1, i + 1))}
          disabled={index === deck.slides.length - 1}
          className="rounded-full p-1 hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <div className="h-3.5 w-px bg-white/15" />
        <button
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
            showNotes ? "bg-sky-500/20 text-sky-300" : "hover:bg-white/10"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>备注 (N)</span>
        </button>
      </div>
    </div>
  );
};
