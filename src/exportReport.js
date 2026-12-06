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
 * Build a fixed-width, mobile-friendly long-image DOM for the full report.
 */
export function buildExportNode(report, { sample = false } = {}) {
  const dims = report.dimensions
    .map((d) => {
      const pct = Math.max(0, Math.min(100, d.position * 100));
      return `<div class="ex-dim">
        <div class="ex-bar-meta">
          <span class="ex-bar-name">${escapeHtml(d.name)}</span>
          <span class="ex-bar-score">${d.score}/50 · ${escapeHtml(d.level)}</span>
        </div>
        <div class="ex-track">
          <div class="ex-fill" style="width:${pct.toFixed(1)}%"></div>
          <div class="ex-mid"></div>
        </div>
        <p class="ex-label">在关系里通常意味着什么</p>
        <p class="ex-p">${escapeHtml(d.meaning)}</p>
        <p class="ex-label">可能的优势</p>
        <p class="ex-p">${escapeHtml(d.strength)}</p>
        <p class="ex-label">需要留意</p>
        <p class="ex-p">${escapeHtml(d.watch)}</p>
      </div>`;
    })
    .join('');

  const combo = (report.combo?.paragraphs || [])
    .map((p) => `<p class="ex-p">${escapeHtml(p)}</p>`)
    .join('');

  const block = (section) =>
    (section?.paragraphs || [])
      .map(
        (p) => `<div class="ex-sub">
        ${p.title ? `<p class="ex-sub-t">${escapeHtml(p.title)}</p>` : ''}
        <p class="ex-p">${escapeHtml(p.text)}</p>
      </div>`,
      )
      .join('');

  const tips = (report.suggestions || [])
    .map((s, i) => {
      const steps = (s.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('');
      const badge = s.firstTry ? `<span class="ex-badge">可以先试的一步</span>` : '';
      return `<div class="ex-tip">
        <div class="ex-tip-h">
          <span class="ex-tip-n">${i + 1}</span>
          <span class="ex-tip-title">${escapeHtml(s.title)}</span>
          ${badge}
        </div>
        <p class="ex-label">为何适合你</p>
        <p class="ex-p">${escapeHtml(s.why)}</p>
        <p class="ex-label">可以怎么做</p>
        <ol class="ex-steps">${steps}</ol>
      </div>`;
    })
    .join('');

  const how = (report.howToRead || [])
    .map((p) => `<li>${escapeHtml(p)}</li>`)
    .join('');

  const wrap = document.createElement('div');
  wrap.className = 'report-export-root';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="report-export-card">
      <div class="ex-brand">关系五维</div>
      <p class="ex-eyebrow">${sample ? '示例 · 完整报告' : '完整报告'} · ${escapeHtml(report.generatedAt || '')}</p>
      <h1 class="ex-keyword">${escapeHtml(report.keyword)}</h1>
      <p class="ex-lead">${escapeHtml(report.keywordExplain || '')}</p>
      ${report.contextBrief?.summary ? `<p class="ex-brief">${escapeHtml(report.contextBrief.summary)}</p>` : ''}

      <h2 class="ex-h2">如何阅读这份报告</h2>
      <ul class="ex-how">${how}</ul>

      <h2 class="ex-h2">五维分数与关系含义</h2>
      <div class="ex-dims">${dims}</div>

      <h2 class="ex-h2">${escapeHtml(report.combo?.title || '突出组合解读')}</h2>
      ${combo}

      <h2 class="ex-h2">${escapeHtml(report.closeness?.title || '靠近与后退')}</h2>
      ${block(report.closeness)}

      <h2 class="ex-h2">${escapeHtml(report.conflict?.title || '吵架或冲突时')}</h2>
      ${block(report.conflict)}

      <h2 class="ex-h2">${escapeHtml(report.commitment?.title || '承诺与节奏')}</h2>
      ${block(report.commitment)}

      <h2 class="ex-h2">针对这次卡点的建议</h2>
      <p class="ex-hint">卡点：${escapeHtml(report.stuckLabel || '')}${report.noPartner ? ' · 写给你自己的模式' : ''}</p>
      ${tips}

      <div class="ex-foot">
        <p class="ex-foot-t">方法与声明</p>
        <p>${escapeHtml(report.disclaimer?.ipip || '')}</p>
        <p class="ex-local">${escapeHtml(report.disclaimer?.local || '作答仅存于本机 · 关系五维')}</p>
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
      padding: 28px 20px 32px;
      background: #fff;
      border: 1px solid #e7e0d6;
    }
    .ex-brand {
      font-weight: 700;
      font-size: 14px;
      letter-spacing: 0.04em;
      color: #2f5d50;
      margin-bottom: 8px;
    }
    .ex-eyebrow {
      margin: 0 0 8px;
      font-size: 12px;
      font-weight: 600;
      color: #2f5d50;
      letter-spacing: 0.03em;
    }
    .ex-keyword {
      margin: 0 0 10px;
      font-size: 22px;
      line-height: 1.35;
      font-weight: 700;
      word-break: break-word;
    }
    .ex-lead, .ex-brief, .ex-hint {
      margin: 0 0 12px;
      font-size: 13px;
      color: #6b6560;
    }
    .ex-brief {
      padding: 8px 10px;
      background: #f6f3ee;
      border-radius: 8px;
      color: #3a3531;
    }
    .ex-h2 {
      margin: 20px 0 8px;
      font-size: 15px;
      font-weight: 700;
      color: #1f1c1a;
      padding-top: 4px;
      border-top: 1px solid #efe9e1;
    }
    .ex-p { margin: 0 0 8px; font-size: 13.5px; color: #3a3531; }
    .ex-label {
      margin: 8px 0 2px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #2f5d50;
    }
    .ex-how {
      margin: 0 0 4px;
      padding-left: 1.1rem;
      font-size: 13px;
      color: #3a3531;
    }
    .ex-how li { margin: 4px 0; }
    .ex-dims { display: flex; flex-direction: column; gap: 16px; }
    .ex-dim {
      padding-bottom: 12px;
      border-bottom: 1px dashed #efe9e1;
    }
    .ex-bar-meta {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      margin-bottom: 5px;
    }
    .ex-bar-name { font-weight: 700; }
    .ex-bar-score { color: #6b6560; white-space: nowrap; }
    .ex-track {
      position: relative;
      height: 8px;
      background: #efe9e1;
      border-radius: 999px;
      overflow: hidden;
      margin-bottom: 6px;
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
    .ex-sub { margin-bottom: 10px; }
    .ex-sub-t {
      margin: 0 0 2px;
      font-size: 13px;
      font-weight: 700;
      color: #1f1c1a;
    }
    .ex-tip {
      margin: 0 0 14px;
      padding: 10px 10px 8px;
      background: #f8faf8;
      border: 1px solid #e7e0d6;
      border-radius: 10px;
    }
    .ex-tip-h {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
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
    }
    .ex-tip-title { font-weight: 700; font-size: 14px; flex: 1; }
    .ex-badge {
      font-size: 11px;
      font-weight: 700;
      color: #8a5a2b;
      background: #f8efe4;
      border-radius: 999px;
      padding: 2px 8px;
    }
    .ex-steps {
      margin: 4px 0 0;
      padding-left: 1.15rem;
      font-size: 13px;
      color: #3a3531;
    }
    .ex-steps li { margin: 3px 0; }
    .ex-foot {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px dashed #e7e0d6;
      font-size: 11px;
      color: #6b6560;
      line-height: 1.5;
    }
    .ex-foot-t { font-weight: 700; color: #1f1c1a; margin: 0 0 6px; font-size: 12px; }
    .ex-foot p { margin: 0 0 8px; }
    .ex-local { font-weight: 600; color: #8a5a2b; }
  `;
  host.appendChild(style);
}

/**
 * Capture the report as a PNG and trigger download.
 */
export async function downloadReportImage(report, { sample = false } = {}) {
  const host = buildExportNode(report, { sample });
  injectExportStyles(host);
  document.body.appendChild(host);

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
    a.download = `关系五维-完整报告-${stamp}.png`;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    host.remove();
  }
}
