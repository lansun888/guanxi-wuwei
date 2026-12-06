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
        <div class="ex-dim-head">
          <span class="ex-bar-name">${escapeHtml(d.name)}</span>
          <span class="ex-scoreblock">
            <span class="ex-score">${d.score}</span>
            <span class="ex-score-meta"><span class="ex-denom">/ 50</span><span class="ex-level">${escapeHtml(d.level)}</span></span>
          </span>
        </div>
        <div class="ex-track">
          <div class="ex-fill" style="width:${pct.toFixed(1)}%"></div>
          <div class="ex-mid"></div>
        </div>
        <p class="ex-label">在关系里通常意味着什么</p>
        <p class="ex-p">${escapeHtml(d.meaning)}</p>
        <div class="ex-split">
          <div>
            <p class="ex-label">可能的优势</p>
            <p class="ex-p">${escapeHtml(d.strength)}</p>
          </div>
          <div>
            <p class="ex-label">需要留意</p>
            <p class="ex-p">${escapeHtml(d.watch)}</p>
          </div>
        </div>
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
      const first = s.firstTry ? ' ex-tip--first' : '';
      const mark = s.firstTry ? `<p class="ex-mark">可以先试的一步</p>` : '';
      return `<div class="ex-tip${first}">
        ${mark}
        <div class="ex-tip-h">
          <span class="ex-tip-n">${String(i + 1).padStart(2, '0')}</span>
          <span class="ex-tip-title">${escapeHtml(s.title)}</span>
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

  const brief = report.contextBrief || {};
  const metaRows = [
    ['感情状态', brief.status],
    ['这次对照', brief.focus],
    ['此刻卡点', brief.stuck],
  ]
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<div class="ex-meta-row"><span class="ex-meta-k">${k}</span><span class="ex-meta-v">${escapeHtml(v)}</span></div>`,
    )
    .join('');

  const sec = (num, title, body) => `
    <div class="ex-sec">
      <h2 class="ex-h2"><span class="ex-sec-n">${num}</span><span>${title}</span></h2>
      ${body}
    </div>`;

  const wrap = document.createElement('div');
  wrap.className = 'report-export-root';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="report-export-card">
      <div class="ex-running">
        <span class="ex-brand">关系五维</span>
        <span class="ex-running-meta">${sample ? '示例 · ' : ''}完整报告 · ${escapeHtml(report.generatedAt || '')}</span>
      </div>
      <h1 class="ex-keyword">${escapeHtml(report.keyword)}</h1>
      <p class="ex-lead">${escapeHtml(report.keywordExplain || '')}</p>
      ${metaRows ? `<div class="ex-meta">${metaRows}</div>` : ''}

      ${sec('01', '如何阅读这份报告', `<ul class="ex-how">${how}</ul>`)}
      ${sec('02', '五维分数与关系含义', `<div class="ex-dims">${dims}</div>`)}
      ${sec('03', escapeHtml(report.combo?.title || '突出组合解读'), combo)}
      ${sec('04', escapeHtml(report.closeness?.title || '靠近与后退'), block(report.closeness))}
      ${sec('05', escapeHtml(report.conflict?.title || '吵架或冲突时'), block(report.conflict))}
      ${sec('06', escapeHtml(report.commitment?.title || '承诺与节奏'), block(report.commitment))}
      ${sec(
        '07',
        '针对这次卡点的建议',
        `<p class="ex-hint">卡点：${escapeHtml(report.stuckLabel || '')}${report.noPartner ? ' · 写给你自己的模式' : ''}</p>${tips}`,
      )}

      <div class="ex-sec ex-foot">
        <h2 class="ex-h2"><span class="ex-sec-n">08</span><span>方法与声明</span></h2>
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
      line-height: 1.7;
      -webkit-font-smoothing: antialiased;
    }
    .report-export-card {
      width: ${EXPORT_WIDTH}px;
      box-sizing: border-box;
      padding: 28px 22px 32px;
      background: #fff;
      border: 1px solid #e7e0d6;
      border-top: 2px solid #2f5d50;
    }
    .ex-running {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid #e7e0d6;
    }
    .ex-brand {
      font-weight: 600;
      font-size: 11px;
      letter-spacing: 0.18em;
      color: #2f5d50;
    }
    .ex-running-meta {
      font-size: 11px;
      color: #6b6560;
    }
    .ex-keyword {
      margin: 0 0 10px;
      padding-bottom: 12px;
      border-bottom: 1px solid #1f1c1a;
      font-size: 20px;
      line-height: 1.35;
      font-weight: 700;
      word-break: break-word;
    }
    .ex-lead {
      margin: 12px 0 14px;
      font-size: 13.5px;
      line-height: 1.75;
      color: #1f1c1a;
    }
    .ex-meta {
      border-top: 1px solid #e7e0d6;
      border-bottom: 1px solid #e7e0d6;
      margin-bottom: 4px;
    }
    .ex-meta-row {
      display: grid;
      grid-template-columns: 4.8em 1fr;
      gap: 8px 12px;
      padding: 8px 0;
      border-top: 1px solid #e7e0d6;
      font-size: 12.5px;
    }
    .ex-meta-row:first-child { border-top: none; }
    .ex-meta-k {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #6b6560;
    }
    .ex-meta-v { color: #1f1c1a; line-height: 1.55; }
    .ex-sec {
      margin-top: 22px;
      padding-top: 14px;
      border-top: 1px solid #e7e0d6;
    }
    .ex-h2 {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin: 0 0 10px;
      font-size: 14px;
      font-weight: 650;
      color: #1f1c1a;
    }
    .ex-sec-n {
      flex: none;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #2f5d50;
      font-variant-numeric: tabular-nums;
    }
    .ex-p { margin: 0 0 10px; font-size: 13px; color: #1f1c1a; line-height: 1.7; }
    .ex-hint {
      margin: 0 0 10px;
      font-size: 12px;
      color: #6b6560;
      line-height: 1.55;
    }
    .ex-label {
      margin: 10px 0 2px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.1em;
      color: #5a5550;
    }
    .ex-how {
      margin: 0;
      padding-left: 1.1rem;
      font-size: 12.5px;
      color: #1f1c1a;
      line-height: 1.65;
    }
    .ex-how li { margin: 5px 0; }
    .ex-dims { display: flex; flex-direction: column; gap: 12px; }
    .ex-dim {
      padding: 12px 10px;
      border: 1px solid #e7e0d6;
      border-radius: 3px;
    }
    .ex-dim-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
      margin-bottom: 8px;
    }
    .ex-bar-name { font-weight: 650; font-size: 13px; }
    .ex-scoreblock {
      display: flex;
      align-items: baseline;
      gap: 4px;
      flex: none;
    }
    .ex-score {
      font-size: 22px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      letter-spacing: -0.02em;
    }
    .ex-score-meta {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0;
    }
    .ex-denom { font-size: 10px; color: #6b6560; }
    .ex-level { font-size: 10px; color: #2f5d50; letter-spacing: 0.04em; }
    .ex-track {
      position: relative;
      height: 5px;
      background: #efe9e1;
      border-radius: 1px;
      overflow: hidden;
      margin-bottom: 4px;
    }
    .ex-fill {
      height: 100%;
      background: #2f5d50;
      border-radius: 1px;
    }
    .ex-mid {
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 0;
      width: 1px;
      background: rgba(0,0,0,0.22);
    }
    .ex-split { margin-top: 4px; }
    .ex-sub { margin-bottom: 12px; }
    .ex-sub-t {
      margin: 0 0 3px;
      font-size: 12.5px;
      font-weight: 650;
      color: #1f1c1a;
    }
    .ex-tip {
      margin: 0 0 14px;
      padding: 2px 0 2px 10px;
      border-left: 2px solid #e7e0d6;
      background: transparent;
    }
    .ex-tip--first { border-left-color: #2f5d50; }
    .ex-mark {
      margin: 0 0 4px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: #2f5d50;
    }
    .ex-tip-h {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 4px;
    }
    .ex-tip-n {
      flex: none;
      font-size: 12px;
      font-weight: 650;
      color: #2f5d50;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.04em;
    }
    .ex-tip-title { font-weight: 650; font-size: 13px; flex: 1; line-height: 1.4; }
    .ex-steps {
      margin: 4px 0 0;
      padding-left: 1.15rem;
      font-size: 12.5px;
      color: #1f1c1a;
      line-height: 1.6;
    }
    .ex-steps li { margin: 4px 0; }
    .ex-foot {
      font-size: 11px;
      color: #6b6560;
      line-height: 1.6;
    }
    .ex-foot p { margin: 0 0 8px; font-size: 11px; color: #6b6560; }
    .ex-local {
      margin-top: 10px !important;
      padding-top: 8px;
      border-top: 1px solid #e7e0d6;
      font-weight: 500;
      color: #6b6560 !important;
    }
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
