import React, { useState } from "react";
import { Check, Copy, Download, ExternalLink, Globe, Loader2, X } from "lucide-react";
import type { Deck } from "../types/deck";
import { buildShareableHtml } from "../lib/shareHtmlBuilder";

interface ShareModalProps {
  deck: Deck;
  connectedMode: "anna" | "standalone";
  publishing: boolean;
  onPublishShare: () => Promise<void>;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  deck,
  connectedMode,
  publishing,
  onPublishShare,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!deck.shareUrl) return;
    try {
      await navigator.clipboard.writeText(deck.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadHtml = () => {
    const html = buildShareableHtml(deck);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deck.title.replace(/[<>:"/\\|?*]/g, "") || "slideforge-deck"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div
        className="w-full max-w-md rounded-2xl p-5 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-panel)",
          border: "1px solid var(--border)",
        }}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">在线分享演示文稿</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1"
            style={{ color: "var(--text-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          将当前幻灯片打包为独立 HTML5 演示页，通过 Anna 公网静态托管发布为可直接在浏览器打开的分享链接（支持键盘翻页与备注查看）。
        </p>

        {deck.shareUrl && (
          <div
            className="mt-4 rounded-xl p-3"
            style={{
              backgroundColor: "var(--success-soft)",
              border: "1px solid var(--border)",
            }}
          >
            <div className="text-[11px] font-semibold" style={{ color: "var(--success)" }}>
              公网分享链接已就绪
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <input
                type="text"
                readOnly
                value={deck.shareUrl}
                className="min-w-0 flex-1 rounded-md px-2 py-1 text-xs outline-none"
                style={{
                  backgroundColor: "var(--bg-panel)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-md px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor: "var(--bg-panel)",
                  border: "1px solid var(--border)",
                }}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <a
                href={deck.shareUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-md px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor: "var(--bg-panel)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={publishing || connectedMode !== "anna"}
            onClick={onPublishShare}
            className="flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {publishing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>正在发布到 Anna Share…</span>
              </>
            ) : (
              <>
                <Globe className="h-4 w-4" />
                <span>
                  {deck.shareUrl ? "更新公网分享版本" : "一键生成 Anna 公网分享链接"}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium"
            style={{
              backgroundColor: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--text-primary)",
            }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>下载独立离线 HTML 演示页</span>
          </button>
        </div>
      </div>
    </div>
  );
};
