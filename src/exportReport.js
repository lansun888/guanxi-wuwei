import html2canvas from 'html2canvas';

const EXPORT_WIDTH = 390;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Build a fixed-width, mobile-friendly long-image DOM for the report.
 * Captured off-screen so on-page chrome (nav, sticky topbar) is excluded.
 */
export function buildExportNode(report, { sample = false } = {}) {
  const bars = report.dimensions
    .map((d) => {
      const pct = Math.max(0, Math.min(100, d.position * 100));
      return `<div class="ex-bar">
        <div class="ex-bar-meta">
          <span class="ex-bar-name">${escapeHtml(d.name)}</span>
          <span class="ex-bar-score">${d.score}/50 · ${escapeHtml(d.level)}</span>
        </div>
        <div class="ex-track">
          <div class="ex-fill" style="width:${pct.toFixed(1)}%"></div>
          <div class="ex-mid"></div>
        </div>
      </div>`;
    })
    .join('');

  const tips = report.suggestions
    .map((s, i) => `<li><span class="ex-tip-n">${i + 1}</span><span class="ex-tip-t">${escapeHtml(s)}</span></li>`)
    .join('');

  const wrap = document.createElement('div');
  wrap.className = 'report-export-root';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="report-export-card">
      <div class="ex-brand">关系五维</div>
      <p class="ex-eyebrow">${sample ? '示例报告' : '你的相处报告'}</p>
      <h1 class="ex-keyword">相处关键词：${escapeHtml(report.keyword)}</h1>
      <p class="ex-lead">分数为量表 10–50 的位置（中点 30），不是常模百分位，也不是诊断。</p>

      <h2 class="ex-h2">五维分数</h2>
      <div class="ex-bars">${bars}</div>

      <h2 class="ex-h2">靠近与后退</h2>
      <p class="ex-p">${escapeHtml(report.closeness)}</p>

      <h2 class="ex-h2">吵架或冲突时</h2>
      <p class="ex-p">${escapeHtml(report.conflict)}</p>

      <h2 class="ex-h2">承诺与节奏</h2>
      <p class="ex-p">${escapeHtml(report.commitment)}</p>

      <h2 class="ex-h2">三条可试的建议</h2>
      <ol class="ex-tips">${tips}</ol>

      <div class="ex-foot">
        <p>题目来自公有领域 IPIP（ipip.ori.org），基于大五人格模型（Goldberg, 1992）。本测试是自我探索参考，不是心理诊断，也不能预测一段关系是否成功。中文题目为产品译本，并非官方 NEO 量表。</p>
        <p class="ex-local">作答仅存于本机 · 关系五维</p>
      </div>
    </div>
  `;
  return wrap;
}

function injectExportStyles(host) {
  const style = document.createElement('style');
  style.textContent = `
    .report-export-root {
      position: fixed;
      left: -10000px;
      top: 0;
      width: ${EXPORT_WIDTH}px;
      z-index: -1;
      pointer-events: none;
      background: #f6f3ee;
      font-family: "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      color: #1f1c1a;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    .report-export-card {
      width: ${EXPORT_WIDTH}px;
      box-sizing: border-box;
      padding: 28px 22px 32px;
      background: #fff;
      border: 1px solid #e7e0d6;
    }
    .ex-brand {
      font-weight: 700;
      font-size: 14px;
      letter-spacing: 0.04em;
      color: #2f5d50;
      margin-bottom: 10px;
    }
    .ex-eyebrow {
      margin: 0 0 8px;
      font-size: 12px;
      font-weight: 600;
      color: #2f5d50;
      letter-spacing: 0.04em;
    }
    .ex-keyword {
      margin: 0 0 10px;
      font-size: 22px;
      line-height: 1.35;
      font-weight: 700;
      word-break: break-word;
    }
    .ex-lead {
      margin: 0 0 18px;
      font-size: 13px;
      color: #6b6560;
    }
    .ex-h2 {
      margin: 18px 0 8px;
      font-size: 15px;
      font-weight: 700;
      color: #1f1c1a;
    }
    .ex-p {
      margin: 0 0 4px;
      font-size: 14px;
      color: #3a3531;
    }
    .ex-bars { display: flex; flex-direction: column; gap: 12px; }
    .ex-bar-meta {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      margin-bottom: 5px;
    }
    .ex-bar-name { font-weight: 600; }
    .ex-bar-score { color: #6b6560; white-space: nowrap; }
    .ex-track {
      position: relative;
      height: 8px;
      background: #efe9e1;
      border-radius: 999px;
      overflow: hidden;
    }
    .ex-fill {
      height: 100%;
      background: linear-gradient(90deg, #6f9b8c, #2f5d50);
      border-radius: inherit;
    }
    .ex-mid {
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 0;
      width: 2px;
      background: rgba(0,0,0,0.18);
    }
    .ex-tips {
      margin: 4px 0 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .ex-tips li {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      font-size: 14px;
      color: #3a3531;
    }
    .ex-tip-n {
      flex: 0 0 22px;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: #e4efe9;
      color: #2f5d50;
      font-size: 12px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 1px;
    }
    .ex-tip-t { flex: 1; }
    .ex-foot {
      margin-top: 22px;
      padding-top: 14px;
      border-top: 1px dashed #e7e0d6;
      font-size: 11px;
      color: #6b6560;
      line-height: 1.5;
    }
    .ex-foot p { margin: 0 0 8px; }
    .ex-local { font-weight: 600; color: #8a5a2b; }
  `;
  host.appendChild(style);
}

/**
 * Capture the report as a PNG and trigger download.
 * @returns {Promise<void>}
 */
export async function downloadReportImage(report, { sample = false } = {}) {
  const host = buildExportNode(report, { sample });
  injectExportStyles(host);
  document.body.appendChild(host);

  // Wait a frame so layout/fonts settle
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const card = host.querySelector('.report-export-card');
  try {
    const canvas = await html2canvas(card, {
      backgroundColor: '#ffffff',
      scale: 2,
      width: EXPORT_WIDTH,
      windowWidth: EXPORT_WIDTH,
      useCORS: true,
      logging: false,
      onclone: (doc) => {
        // Ensure cloned root is visible for capture (html2canvas needs layout)
        const clonedRoot = doc.querySelector('.report-export-root');
        if (clonedRoot) {
          clonedRoot.style.left = '0';
          clonedRoot.style.top = '0';
          clonedRoot.style.position = 'absolute';
          clonedRoot.style.zIndex = '0';
        }
      },
    });

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `关系五维-报告-${stamp}.png`;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    host.remove();
  }
}
