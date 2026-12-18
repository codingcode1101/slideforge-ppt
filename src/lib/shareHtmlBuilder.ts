import type { Deck } from "../types/deck";
import { SLIDE_THEMES } from "./themes";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Build a self-contained, zero-dependency HTML5 presentation document
 * suitable for Anna `share.publish` public URLs or standalone download.
 */
export function buildShareableHtml(deck: Deck): string {
  const theme = SLIDE_THEMES[deck.themeId] ?? SLIDE_THEMES["swiss-editorial"];
  const safeDeckJson = JSON.stringify({
    title: deck.title,
    theme,
    slides: deck.slides,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(deck.title)} — SlideForge</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%; height: 100%;
      background: #0d1017;
      color: #f3f6fb;
      font-family: ${theme.cssFont};
      overflow: hidden;
    }
    .stage {
      width: 100vw; height: 100vh;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      padding: 20px 24px 64px;
    }
    .frame {
      width: min(94vw, calc((100vh - 96px) * 16 / 9));
      aspect-ratio: 16 / 9;
      background: ${theme.bg};
      color: ${theme.text};
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 24px 64px rgba(0,0,0,0.45);
      position: relative;
      display: flex;
      flex-direction: column;
    }
    .slide-inner {
      flex: 1;
      padding: 5.5% 5.5% 4.5%;
      display: flex;
      flex-direction: column;
      gap: 16px;
      overflow: hidden;
    }
    .accent-bar { width: 42px; height: 4px; background: ${theme.accent}; border-radius: 2px; }
    .title { font-size: clamp(20px, 2.5vw, 34px); font-weight: 700; line-height: 1.2; }
    .subtitle { font-size: clamp(12px, 1.25vw, 17px); color: ${theme.textMuted}; line-height: 1.5; }
    .cover { justify-content: center; padding-left: 8%; border-left: 14px solid ${theme.accent}; }
    .cover .title { font-size: clamp(28px, 3.8vw, 52px); max-width: 88%; }
    .cover .eyebrow { color: ${theme.accent}; font-weight: 700; letter-spacing: 0.12em; font-size: 12px; }
    .closing { justify-content: center; align-items: center; text-align: center; border-bottom: 12px solid ${theme.accent}; }
    .closing .quote { font-size: clamp(16px, 1.9vw, 26px); color: ${theme.accent}; font-style: italic; max-width: 78%; }
    .list { display: flex; flex-direction: column; gap: 10px; flex: 1; justify-content: center; }
    .card {
      background: ${theme.surface};
      border: 1px solid ${theme.border};
      border-radius: 8px;
      padding: 12px 16px;
    }
    .card-accent { border-left: 4px solid ${theme.accent}; }
    .card h3 { font-size: clamp(13px, 1.35vw, 18px); margin-bottom: 4px; }
    .card p { font-size: clamp(11px, 1.1vw, 15px); color: ${theme.textMuted}; line-height: 1.45; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; flex: 1; }
    .grid-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; flex: 1; align-items: center; }
    .metric-val { font-size: clamp(26px, 3.2vw, 46px); font-weight: 800; color: ${theme.accent}; margin-bottom: 8px; }
    .grid-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; flex: 1; align-items: stretch; }
    .pill { display: inline-block; padding: 4px 10px; border-radius: 999px; background: ${theme.accent}; color: ${theme.accentText}; font-size: 12px; font-weight: 700; margin-bottom: 10px; }
    .img-box { width: 100%; height: 100%; border-radius: 10px; overflow: hidden; background: ${theme.surfaceAlt}; border: 1px solid ${theme.border}; display: flex; align-items: center; justify-content: center; }
    .img-box img { width: 100%; height: 100%; object-fit: cover; }
    .controls {
      position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: 12px;
      background: rgba(20, 24, 34, 0.9); border: 1px solid rgba(255,255,255,0.12);
      padding: 8px 14px; border-radius: 999px; backdrop-filter: blur(8px);
      font-size: 13px;
    }
    .controls button {
      background: rgba(255,255,255,0.1); color: #fff; border: none;
      padding: 5px 12px; border-radius: 999px; cursor: pointer; font-size: 12px;
    }
    .controls button:hover { background: rgba(255,255,255,0.2); }
    .notes-bar {
      position: fixed; bottom: 64px; left: 50%; transform: translateX(-50%);
      width: min(86vw, 760px); background: rgba(16, 20, 29, 0.94);
      border: 1px solid rgba(255,255,255,0.14); border-radius: 10px;
      padding: 12px 16px; font-size: 13px; line-height: 1.5; color: #dbe2f0;
      display: none;
    }
    .notes-bar.open { display: block; }
  </style>
</head>
<body>
  <div class="stage">
    <div id="frame" class="frame"></div>
  </div>
  <div id="notes" class="notes-bar"></div>
  <div class="controls">
    <button id="prev">← 上一页</button>
    <span id="counter">1 / 1</span>
    <button id="next">下一页 →</button>
    <button id="toggleNotes">演讲备注</button>
  </div>
  <script>
    const DATA = ${safeDeckJson};
    let index = 0;
    let showNotes = false;
    const frame = document.getElementById("frame");
    const counter = document.getElementById("counter");
    const notesEl = document.getElementById("notes");

    function esc(s) {
      return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    }

    function render() {
      const s = DATA.slides[index] || {};
      counter.textContent = (index + 1) + " / " + DATA.slides.length;
      notesEl.textContent = s.notes ? ("演讲备注：" + s.notes) : "本页暂无演讲备注";
      notesEl.className = "notes-bar" + (showNotes ? " open" : "");

      if (s.layout === "cover") {
        frame.innerHTML = '<div class="slide-inner cover">' +
          (s.eyebrow ? '<div class="eyebrow">' + esc(s.eyebrow) + '</div>' : '') +
          '<div class="title">' + esc(s.title) + '</div>' +
          (s.subtitle ? '<div class="subtitle">' + esc(s.subtitle) + '</div>' : '') +
          (s.author ? '<div class="subtitle" style="margin-top:20px;font-size:13px">' + esc(s.author) + '</div>' : '') +
          '</div>';
        return;
      }

      if (s.layout === "closing") {
        frame.innerHTML = '<div class="slide-inner closing">' +
          '<div class="title">' + esc(s.title) + '</div>' +
          (s.quote ? '<div class="quote">“' + esc(s.quote) + '”</div>' : '') +
          '<div class="subtitle">' + esc([s.subtitle, s.author].filter(Boolean).join(" · ")) + '</div>' +
          '</div>';
        return;
      }

      let body = "";
      if (s.layout === "agenda" || s.layout === "bullets") {
        body = '<div class="list">' + (s.bullets || []).map((b, i) =>
          '<div class="card card-accent"><h3>' +
          (s.layout === "agenda" ? '<span style="color:' + DATA.theme.accent + ';margin-right:8px">' + String(i+1).padStart(2,"0") + '</span>' : '') +
          esc(b.heading) + '</h3>' + (b.detail ? '<p>' + esc(b.detail) + '</p>' : '') + '</div>'
        ).join("") + '</div>';
      } else if (s.layout === "two-column") {
        body = '<div class="grid-2">' +
          '<div class="card"><h3>' + esc(s.leftTitle) + '</h3><ul style="padding-left:18px;margin-top:10px;line-height:1.7">' +
          (s.leftBullets || []).map(x => '<li>' + esc(x) + '</li>').join("") + '</ul></div>' +
          '<div class="card" style="background:' + DATA.theme.accentSoft + ';border-color:' + DATA.theme.accent + '"><h3 style="color:' + DATA.theme.accent + '">' + esc(s.rightTitle) + '</h3><ul style="padding-left:18px;margin-top:10px;line-height:1.7">' +
          (s.rightBullets || []).map(x => '<li>' + esc(x) + '</li>').join("") + '</ul></div></div>';
      } else if (s.layout === "metrics") {
        body = '<div class="grid-metrics">' + (s.metrics || []).map(m =>
          '<div class="card" style="border-top:4px solid ' + DATA.theme.accent + ';padding:20px"><div class="metric-val">' + esc(m.value) + '</div><h3>' + esc(m.label) + '</h3><p>' + esc(m.caption) + '</p></div>'
        ).join("") + '</div>';
      } else if (s.layout === "timeline") {
        body = '<div class="grid-steps">' + (s.steps || []).map(st =>
          '<div class="card"><span class="pill">' + esc(st.phase) + '</span><h3>' + esc(st.title) + '</h3><p>' + esc(st.detail) + '</p></div>'
        ).join("") + '</div>';
      } else if (s.layout === "image-text") {
        body = '<div class="grid-2"><div class="list">' + (s.bullets || []).map(b =>
          '<div class="card"><h3>' + esc(b.heading) + '</h3><p>' + esc(b.detail) + '</p></div>'
        ).join("") + '</div><div class="img-box">' +
          (s.imageUrl ? '<img src="' + esc(s.imageUrl) + '" alt="" />' : '<p style="padding:20px;color:' + DATA.theme.textMuted + ';text-align:center">' + esc(s.imagePrompt || "Slide Visual") + '</p>') +
          '</div></div>';
      }

      frame.innerHTML = '<div class="slide-inner"><div class="accent-bar"></div><div class="title">' +
        esc(s.title) + '</div>' +
        (s.subtitle ? '<div class="subtitle">' + esc(s.subtitle) + '</div>' : '') +
        body + '</div>';
    }

    function go(delta) {
      index = Math.max(0, Math.min(DATA.slides.length - 1, index + delta));
      render();
    }
    document.getElementById("prev").onclick = () => go(-1);
    document.getElementById("next").onclick = () => go(1);
    document.getElementById("toggleNotes").onclick = () => { showNotes = !showNotes; render(); };
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key.toLowerCase() === "n") { showNotes = !showNotes; render(); }
    });
    render();
  </script>
</body>
</html>`;
}
