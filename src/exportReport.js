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
  const scoreRows = (report.dimensions || [])
    .map((d) => {
      const pct = Math.max(0, Math.min(100, d.position * 100));
      return `<tr>
        <td class="ex-sn">${escapeHtml(d.name)}</td>
        <td class="ex-snum">${d.score}<span class="ex-sden">/50</span></td>
        <td class="ex-slv">${escapeHtml(d.level)}</td>
        <td class="ex-spos"><span class="ex-mini"><span class="ex-mfill" style="width:${pct.toFixed(1)}%"></span><span class="ex-mmid"></span></span></td>
      </tr>`;
    })
    .join('');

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
        <p class="ex-label">可能的优势</p>
        <p class="ex-p">${escapeHtml(d.strength)}</p>
        <p class="ex-label">需要留意</p>
        <p class="ex-p">${escapeHtml(d.watch)}</p>
        ${d.scene ? `<p class="ex-label">在相处里的具体样子</p><p class="ex-p">${escapeHtml(d.scene)}</p>` : ''}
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
      const mark = s.firstTry ? `<span class="ex-mark">可以先试的一步</span>` : '';
      const alt = s.alt ? `<p class="ex-alt">${escapeHtml(s.alt)}</p>` : '';
      return `<div class="ex-tip">
        <div class="ex-tip-h">
          <span class="ex-tip-n">${String(i + 1).padStart(2, '0')}</span>
          <span class="ex-tip-title">${escapeHtml(s.title)}</span>
          ${mark}
        </div>
        <p class="ex-label">为何适合你</p>
        <p class="ex-p">${escapeHtml(s.why)}</p>
        <p class="ex-label">可以怎么做</p>
        <ol class="ex-steps">${steps}</ol>
        ${alt}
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

  const sampleNote = sample ? ' · 示例' : '';

  const wrap = document.createElement('div');
  wrap.className = 'report-export-root';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="report-export-card">
      <div class="ex-letterhead">
        <span class="ex-brand">关系五维</span>
        <span class="ex-running-meta">完整报告 · ${escapeHtml(report.generatedAt || '')}${sampleNote}</span>
      </div>
      <div class="ex-rule"></div>
      <h1 class="ex-keyword">${escapeHtml(report.keyword)}</h1>
      <p class="ex-lead">${escapeHtml(report.keywordExplain || '')}</p>
      ${metaRows ? `<div class="ex-meta">${metaRows}</div>` : ''}

      ${report.overview?.points?.length ? `<div class="ex-overview"><p class="ex-overview-t">${escapeHtml(report.overview.title || '这次报告建议你先抓住的三点')}</p><ol>${report.overview.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol></div>` : ''}

      <div class="ex-score-summary">
        <div class="ex-score-head">
          <span class="ex-score-title">五维分数总表</span>
        </div>
        <table class="ex-score-table">
          <thead><tr><th>维度</th><th>分数</th><th>等级</th><th>位置</th></tr></thead>
          <tbody>${scoreRows}</tbody>
        </table>
      </div>

      ${sec('01', '如何阅读这份报告', `<ul class="ex-how">${how}</ul>`)}
      ${sec('02', '五维分数与关系含义', `<div class="ex-dims">${dims}</div>`)}
      ${sec('03', escapeHtml(report.combo?.title || '突出组合解读'), combo)}
      ${sec('04', escapeHtml(report.closeness?.title || '靠近与后退'), block(report.closeness))}
      ${sec('05', escapeHtml(report.conflict?.title || '吵架或冲突时'), block(report.conflict))}
      ${sec('06', escapeHtml(report.commitment?.title || '承诺与节奏'), block(report.commitment))}
      ${sec(
        '07',
        escapeHtml(report.otherView?.title || '和你相处的人可能会感受到什么'),
        block(report.otherView),
      )}
      ${sec(
        '08',
        '针对这次卡点的建议',
        `<p class="ex-hint">卡点：${escapeHtml(report.stuckLabel || '')}${report.noPartner ? ' · 写给你自己的模式' : ''}</p>${tips}${
          report.weekSignals?.items?.length
            ? `<div class="ex-week"><p class="ex-label">${escapeHtml(report.weekSignals.title || '本周可以先观察的信号')}</p><ul>${report.weekSignals.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul></div>`
            : ''
        }`,
      )}
      ${sec('09', escapeHtml(report.closing?.title || '收束'), block(report.closing))}

      <div class="ex-sec ex-foot">
        <h2 class="ex-h2"><span class="ex-sec-n">10</span><span>方法与声明</span></h2>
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
      background: #e8e6e2;
      font-family: "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      color: #1a1816;
      line-height: 1.7;
      -webkit-font-smoothing: antialiased;
    }
    .report-export-card {
      width: ${EXPORT_WIDTH}px;
      box-sizing: border-box;
      padding: 28px 22px 32px;
      background: #fffcf7;
      border: 1px solid #d9d4cc;
    }
    .ex-letterhead {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 8px;
    }
    .ex-brand {
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-weight: 600;
      font-size: 13px;
      letter-spacing: 0.2em;
      color: #1a1816;
    }
    .ex-running-meta {
      font-size: 11px;
      color: #6b6560;
    }
    .ex-rule {
      border-top: 1px solid #1a1816;
      border-bottom: 1px solid #1a1816;
      padding-bottom: 2px;
      margin: 0 0 16px;
      height: 0;
    }
    .ex-keyword {
      margin: 0 0 12px;
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-size: 22px;
      line-height: 1.35;
      font-weight: 600;
      letter-spacing: 0.04em;
      word-break: break-word;
    }
    .ex-lead {
      margin: 0 0 14px;
      font-size: 13px;
      line-height: 1.8;
      color: #2c2926;
    }
    .ex-meta {
      border-top: 1px solid #d9d4cc;
      margin-bottom: 14px;
    }
    .ex-meta-row {
      display: grid;
      grid-template-columns: 4.8em 1fr;
      gap: 6px 12px;
      padding: 7px 0;
      border-bottom: 1px solid #d9d4cc;
      font-size: 12px;
    }
    .ex-meta-k {
      font-size: 11px;
      letter-spacing: 0.06em;
      color: #6b6560;
    }
    .ex-meta-v { color: #1a1816; line-height: 1.55; }
    .ex-overview { margin: 0 0 14px; padding-bottom: 12px; border-bottom: 1px solid #d9d4cc; }
    .ex-overview-t {
      margin: 0 0 6px;
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.06em;
    }
    .ex-overview ol { margin: 0; padding-left: 1.15rem; font-size: 12.5px; line-height: 1.7; }
    .ex-overview li { margin: 4px 0; }
    .ex-alt { margin: 6px 0 0; font-size: 11.5px; color: #6b6560; line-height: 1.55; }
    .ex-week { margin-top: 12px; }
    .ex-week ul { margin: 4px 0 0; padding-left: 1.1rem; font-size: 12px; line-height: 1.6; color: #1a1816; }

    .ex-score-summary { margin: 0 0 4px; }
    .ex-score-head { margin-bottom: 8px; }
    .ex-score-title {
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.08em;
    }
    .ex-score-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .ex-score-table th, .ex-score-table td {
      padding: 6px 4px;
      border-bottom: 1px solid #d9d4cc;
      vertical-align: middle;
    }
    .ex-score-table thead th {
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.08em;
      color: #6b6560;
      text-align: left;
      border-top: 1px solid #1a1816;
      border-bottom: 1px solid #1a1816;
    }
    .ex-score-table th:nth-child(2), .ex-score-table td:nth-child(2) {
      text-align: right;
      width: 3.8em;
      font-variant-numeric: tabular-nums;
    }
    .ex-score-table th:nth-child(3), .ex-score-table td:nth-child(3) {
      text-align: center;
      width: 2.8em;
    }
    .ex-score-table th:nth-child(4), .ex-score-table td:nth-child(4) { width: 26%; }
    .ex-snum { font-weight: 600; font-variant-numeric: tabular-nums; }
    .ex-sden { font-size: 10px; font-weight: 400; color: #6b6560; }
    .ex-mini {
      position: relative;
      display: block;
      height: 3px;
      background: #ebe6df;
      overflow: hidden;
    }
    .ex-mfill { display: block; height: 100%; background: #2f5d50; }
    .ex-mmid {
      position: absolute;
      left: 50%;
      top: -2px;
      bottom: -2px;
      width: 1px;
      background: rgba(0,0,0,0.28);
    }
    .ex-sec {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px solid #d9d4cc;
    }
    .ex-h2 {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin: 0 0 8px;
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-size: 14px;
      font-weight: 600;
      color: #1a1816;
    }
    .ex-sec-n {
      flex: none;
      font-family: "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.06em;
      color: #5a5550;
      font-variant-numeric: tabular-nums;
    }
    .ex-p { margin: 0 0 8px; font-size: 12.5px; color: #1a1816; line-height: 1.7; }
    .ex-hint {
      margin: 0 0 10px;
      font-size: 11.5px;
      color: #6b6560;
      line-height: 1.55;
    }
    .ex-label {
      margin: 8px 0 2px;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.1em;
      color: #8a847c;
    }
    .ex-how {
      margin: 0;
      padding-left: 1.1rem;
      font-size: 12px;
      color: #1a1816;
      line-height: 1.65;
    }
    .ex-how li { margin: 4px 0; }
    .ex-dims { display: flex; flex-direction: column; gap: 0; }
    .ex-dim {
      padding: 12px 0 10px;
      border-top: 1px solid #d9d4cc;
    }
    .ex-dim:first-child { border-top-color: #1a1816; }
    .ex-dim-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
      margin-bottom: 6px;
    }
    .ex-bar-name {
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-weight: 600;
      font-size: 13px;
      letter-spacing: 0.03em;
    }
    .ex-scoreblock {
      display: flex;
      align-items: baseline;
      gap: 4px;
      flex: none;
    }
    .ex-score {
      font-size: 20px;
      font-weight: 600;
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
    .ex-level { font-size: 10px; color: #5a5550; letter-spacing: 0.04em; }
    .ex-track {
      position: relative;
      height: 3px;
      background: #ebe6df;
      overflow: hidden;
      margin-bottom: 4px;
    }
    .ex-fill { height: 100%; background: #2f5d50; }
    .ex-mid {
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 0;
      width: 1px;
      background: rgba(0,0,0,0.28);
    }
    .ex-sub { margin-bottom: 10px; }
    .ex-sub-t {
      margin: 0 0 2px;
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-size: 12.5px;
      font-weight: 600;
      color: #1a1816;
    }
    .ex-tip { margin: 0 0 14px; padding: 0; }
    .ex-tip-h {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px 8px;
      margin-bottom: 4px;
    }
    .ex-tip-n {
      flex: none;
      font-size: 11px;
      font-weight: 500;
      color: #5a5550;
      font-variant-numeric: tabular-nums;
    }
    .ex-tip-title {
      font-family: "Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif;
      font-weight: 600;
      font-size: 13px;
      flex: 1;
      line-height: 1.4;
    }
    .ex-mark {
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.06em;
      color: #2f5d50;
      border-bottom: 1px solid rgba(47,93,80,0.35);
    }
    .ex-steps {
      margin: 4px 0 0;
      padding-left: 1.15rem;
      font-size: 12px;
      color: #1a1816;
      line-height: 1.6;
    }
    .ex-steps li { margin: 3px 0; }
    .ex-foot {
      font-size: 11px;
      color: #6b6560;
      line-height: 1.6;
    }
    .ex-foot p { margin: 0 0 8px; font-size: 11px; color: #6b6560; }
    .ex-local {
      margin-top: 10px !important;
      padding-top: 8px;
      border-top: 1px solid #d9d4cc;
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
      backgroundColor: '#fffcf7',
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
