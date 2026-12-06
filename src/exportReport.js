import html2canvas from 'html2canvas';

const EXPORT_WIDTH = 390;

const DIM_COLORS = {
  E: '#5b7c99',
  A: '#5f8f74',
  C: '#8a7355',
  ES: '#9a6b7c',
  O: '#6f6a95',
};

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildExportNode(report, { sample = false } = {}) {
  const sampleNote = sample ? ' · 示例' : '';
  const topHint = (report.keywordFactors || [])
    .slice(0, 2)
    .map((f) => `${f.name}${f.high ? '偏高' : '偏低'}`)
    .join('、');

  const guide = (report.guideModules || [])
    .map(
      (m) => `<div class="ex-guide tone-${escapeHtml(m.tone || 'mint')}"><b>${escapeHtml(m.title)}</b><span>${escapeHtml(m.blurb)}</span></div>`,
    )
    .join('');

  const circ = 2 * Math.PI * 54;
  const seg = circ * (58 / 360);
  const arcs = (report.dimensions || [])
    .map((d, i) => {
      const color = DIM_COLORS[d.id] || '#6b6560';
      const rot = -90 + i * 72;
      const op = (0.4 + Math.abs(d.position - 0.5) * 1.15).toFixed(2);
      return `<circle cx="80" cy="80" r="54" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${seg.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(${rot} 80 80)" opacity="${op}"></circle>`;
    })
    .join('');

  const dash = (report.dimensions || [])
    .map((d) => {
      const color = DIM_COLORS[d.id] || '#6b6560';
      const pct = Math.max(0, Math.min(100, d.position * 100));
      return `<div class="ex-dash"><span class="ex-dn">${escapeHtml(d.name)}</span><span class="ex-ds" style="color:${color}">${d.score}<i>/50</i></span><span class="ex-dl">${escapeHtml(d.level)}</span><span class="ex-db"><i style="width:${pct.toFixed(1)}%;background:${color}"></i></span></div>`;
    })
    .join('');

  const portrait = (side) => {
    if (!side) return '';
    const rows = (side.rows || [])
      .map(
        (row) => `<div class="ex-pr"><span class="ex-pl">${escapeHtml(row.label)}</span><span class="ex-pv">${escapeHtml(row.value)}</span></div>`,
      )
      .join('');
    return `<div class="ex-pc"><div class="ex-ph"><span class="ex-ptag">${escapeHtml(side.tag || '')}</span><b>${escapeHtml(side.title || '')}</b></div>${rows}</div>`;
  };

  const dims = (report.dimensions || [])
    .map((d) => {
      const color = DIM_COLORS[d.id] || '#6b6560';
      const pct = Math.max(0, Math.min(100, d.position * 100));
      return `<div class="ex-dim">
        <div class="ex-dim-h"><b>${escapeHtml(d.name)}</b><span style="color:${color}">${d.score}<i>/50 · ${escapeHtml(d.level)}</i></span></div>
        <div class="ex-track"><div class="ex-fill" style="width:${pct.toFixed(1)}%;background:${color}"></div><div class="ex-mid"></div></div>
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

  const block = (section) =>
    (section?.paragraphs || [])
      .map(
        (p) => `<div class="ex-sub">${p.title ? `<p class="ex-sub-t">${escapeHtml(p.title)}</p>` : ''}<p class="ex-p">${escapeHtml(p.text)}</p></div>`,
      )
      .join('');

  const tips = (report.suggestions || [])
    .map((s, i) => {
      const steps = (s.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('');
      const mark = s.firstTry ? `<span class="ex-mark">可以先试的一步</span>` : '';
      const alt = s.alt ? `<p class="ex-alt">${escapeHtml(s.alt)}</p>` : '';
      return `<div class="ex-tip"><div class="ex-tip-h"><span>${String(i + 1).padStart(2, '0')}</span><b>${escapeHtml(s.title)}</b>${mark}</div><p class="ex-label">为何适合你</p><p class="ex-p">${escapeHtml(s.why)}</p><p class="ex-label">可以怎么做</p><ol class="ex-steps">${steps}</ol>${alt}</div>`;
    })
    .join('');

  const how = (report.howToRead || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('');
  const brief = report.contextBrief || {};
  const portraits = report.portraits || {};

  const wrap = document.createElement('div');
  wrap.className = 'report-export-root';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `
    <div class="report-export-card">
      <div class="ex-page">
        <div class="ex-chip">1/4 · 这份报告看什么</div>
        <h1 class="ex-h1">六块内容，把相处模式说清楚</h1>
        <p class="ex-sub">覆盖靠近、冲突、节奏与可试用的小行动 · 不作诊断</p>
        <div class="ex-guide-grid">${guide}</div>
        <div class="ex-tipbox"><b>可以先盯这里</b><span>${topHint ? `这次更偏离中点的是「${escapeHtml(topHint)}」。` : '下一屏先看五维位置。'}</span></div>
      </div>

      <div class="ex-page">
        <div class="ex-chip">2/4 · 总览</div>
        <h1 class="ex-h1 center">${escapeHtml(report.keyword)}</h1>
        <p class="ex-sub center">${escapeHtml(report.keywordLead || '')}</p>
        <div class="ex-radar">
          <svg viewBox="0 0 160 160" width="160" height="160">
            <circle cx="80" cy="80" r="62" fill="none" stroke="#ebe6df" stroke-width="9"></circle>
            ${arcs}
            <circle cx="80" cy="80" r="42" fill="#fff"></circle>
            <text x="80" y="78" text-anchor="middle" fill="#1a1816" font-size="12" font-weight="700">${escapeHtml((report.keyword || '').slice(0, 6))}</text>
            <text x="80" y="94" text-anchor="middle" fill="#8a847c" font-size="9">五维轮廓</text>
          </svg>
          <p class="ex-radar-note">环上五段表示各维相对中点的位置 · 不是把五维加成一个总分</p>
        </div>
        <div class="ex-dash-grid">${dash}</div>
      </div>

      <div class="ex-page">
        <div class="ex-chip">3/4 · 双画像</div>
        <h1 class="ex-h1 center">${escapeHtml(portraits.title || '你的关系双画像')}</h1>
        <div class="ex-portraits">${portrait(portraits.left)}${portrait(portraits.right)}</div>
      </div>

      <div class="ex-page">
        <div class="ex-chip">4/4 · 完整解读${sampleNote}</div>
        <h1 class="ex-h1">${escapeHtml(report.keyword)}</h1>
        <p class="ex-p">${escapeHtml(report.keywordExplain || '')}</p>
        <div class="ex-meta">
          ${brief.status ? `<div><span>感情状态</span><b>${escapeHtml(brief.status)}</b></div>` : ''}
          ${brief.focus ? `<div><span>这次对照</span><b>${escapeHtml(brief.focus)}</b></div>` : ''}
          ${brief.stuck ? `<div><span>此刻卡点</span><b>${escapeHtml(brief.stuck)}</b></div>` : ''}
        </div>
        ${report.overview?.points?.length ? `<h2 class="ex-h2">${escapeHtml(report.overview.title || '先抓住的三点')}</h2><ol class="ex-how">${report.overview.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol>` : ''}
        <h2 class="ex-h2">如何阅读这份报告</h2>
        <ul class="ex-how">${how}</ul>
        <h2 class="ex-h2">五维分数与关系含义</h2>
        ${dims}
        <h2 class="ex-h2">${escapeHtml(report.combo?.title || '突出组合')}</h2>
        ${(report.combo?.paragraphs || []).map((p) => `<p class="ex-p">${escapeHtml(p)}</p>`).join('')}
        <h2 class="ex-h2">${escapeHtml(report.closeness?.title || '靠近与后退')}</h2>
        ${block(report.closeness)}
        <h2 class="ex-h2">${escapeHtml(report.conflict?.title || '冲突')}</h2>
        ${block(report.conflict)}
        <h2 class="ex-h2">${escapeHtml(report.commitment?.title || '承诺与节奏')}</h2>
        ${block(report.commitment)}
        <h2 class="ex-h2">${escapeHtml(report.otherView?.title || '对方视角')}</h2>
        ${block(report.otherView)}
        <h2 class="ex-h2">针对这次卡点的建议</h2>
        <p class="ex-hint">卡点：${escapeHtml(report.stuckLabel || '')}${report.noPartner ? ' · 写给你自己的模式' : ''}</p>
        ${tips}
        ${report.weekSignals?.items?.length ? `<p class="ex-label">${escapeHtml(report.weekSignals.title || '本周观察信号')}</p><ul class="ex-how">${report.weekSignals.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>` : ''}
        <h2 class="ex-h2">${escapeHtml(report.closing?.title || '收束')}</h2>
        ${block(report.closing)}
        <div class="ex-foot">
          <p class="ex-foot-t">方法与声明</p>
          <p>${escapeHtml(report.disclaimer?.ipip || '')}</p>
          <p class="ex-local">${escapeHtml(report.disclaimer?.local || '作答仅存于本机 · 关系五维')}</p>
        </div>
      </div>
    </div>
  `;
  return wrap;
}

function injectExportStyles(host) {
  const style = document.createElement('style');
  style.textContent = `
    .report-export-root {
      position: fixed; left: -10000px; top: 0; width: ${EXPORT_WIDTH}px; z-index: -1;
      pointer-events: none; background: #f3f1ec;
      font-family: "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      color: #1a1816; line-height: 1.65; -webkit-font-smoothing: antialiased;
    }
    .report-export-card { width: ${EXPORT_WIDTH}px; box-sizing: border-box; padding: 12px; background: #f3f1ec; }
    .ex-page {
      background: #fff; border-radius: 18px; padding: 20px 16px 22px; margin-bottom: 12px;
      border: 1px solid #ebe6df;
    }
    .ex-chip {
      display: inline-block; font-size: 11px; font-weight: 700; color: #5f8f74;
      background: #eaf3ee; border-radius: 999px; padding: 4px 9px; margin-bottom: 10px;
    }
    .ex-h1 { margin: 0 0 8px; font-size: 20px; font-weight: 750; line-height: 1.35; }
    .ex-h1.center { text-align: center; }
    .ex-sub { margin: 0 0 12px; font-size: 12.5px; color: #6b6560; line-height: 1.6; }
    .ex-sub.center { text-align: center; }
    .ex-guide-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ex-guide { border-radius: 12px; padding: 10px; min-height: 78px; }
    .ex-guide b { display: block; font-size: 13px; margin-bottom: 4px; }
    .ex-guide span { font-size: 11px; color: #5a5550; line-height: 1.45; }
    .tone-rose { background: #f8ecee; } .tone-mint { background: #eaf3ee; }
    .tone-sky { background: #eaf1f7; } .tone-sand { background: #f4eee6; }
    .tone-lilac { background: #efedf6; } .tone-peach { background: #f7efe7; }
    .ex-tipbox { margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: #eef3f0; }
    .ex-tipbox b { display: block; font-size: 12px; color: #2f5d50; margin-bottom: 2px; }
    .ex-tipbox span { font-size: 11.5px; color: #4a4540; line-height: 1.5; }
    .ex-radar { display: flex; flex-direction: column; align-items: center; gap: 6px; margin: 6px 0 12px; }
    .ex-radar-note { margin: 0; font-size: 10.5px; color: #8a847c; text-align: center; }
    .ex-dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ex-dash { background: #faf8f5; border-radius: 12px; padding: 10px; border: 1px solid #f0ebe3; }
    .ex-dn { display: block; font-size: 11px; color: #6b6560; margin-bottom: 2px; }
    .ex-ds { display: block; font-size: 22px; font-weight: 750; font-variant-numeric: tabular-nums; line-height: 1.1; }
    .ex-ds i { font-style: normal; font-size: 11px; font-weight: 500; color: #9a948c; margin-left: 1px; }
    .ex-dl { display: block; font-size: 10px; color: #8a847c; margin: 2px 0 6px; }
    .ex-db { display: block; height: 4px; background: #ebe6df; border-radius: 999px; overflow: hidden; }
    .ex-db i { display: block; height: 100%; border-radius: inherit; }
    .ex-portraits { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
    .ex-pc { border: 1px solid #ebe6df; border-radius: 14px; padding: 12px 12px 6px; }
    .ex-ph { margin-bottom: 6px; padding-bottom: 8px; border-bottom: 1px solid #f0ebe3; }
    .ex-ptag {
      display: inline-block; font-size: 10px; font-weight: 700; letter-spacing: 0.05em;
      color: #5f8f74; background: #eaf3ee; border-radius: 999px; padding: 2px 7px; margin-bottom: 4px;
    }
    .ex-pc:nth-child(2) .ex-ptag { color: #9a6b7c; background: #f6eef1; }
    .ex-ph b { display: block; font-size: 14px; }
    .ex-pr { padding: 8px 0; border-bottom: 1px solid #f3efe9; }
    .ex-pr:last-child { border-bottom: none; }
    .ex-pl { display: block; font-size: 10px; color: #8a847c; margin-bottom: 2px; }
    .ex-pv { display: block; font-size: 13px; font-weight: 650; line-height: 1.4; }
    .ex-meta { margin: 0 0 10px; }
    .ex-meta div {
      display: grid; grid-template-columns: 4.8em 1fr; gap: 6px; padding: 7px 8px;
      background: #faf8f5; border-radius: 8px; margin-bottom: 6px; font-size: 12px;
    }
    .ex-meta span { color: #8a847c; font-size: 11px; }
    .ex-meta b { font-weight: 600; }
    .ex-h2 {
      margin: 16px 0 8px; font-size: 14px; font-weight: 700; padding-top: 10px;
      border-top: 1px solid #ebe6df;
    }
    .ex-p { margin: 0 0 8px; font-size: 12.5px; line-height: 1.7; color: #2c2926; }
    .ex-hint { margin: 0 0 8px; font-size: 11.5px; color: #6b6560; }
    .ex-label { margin: 8px 0 2px; font-size: 10px; font-weight: 600; letter-spacing: 0.08em; color: #8a847c; }
    .ex-how { margin: 0 0 6px; padding-left: 1.1rem; font-size: 12px; line-height: 1.6; }
    .ex-how li { margin: 4px 0; }
    .ex-dim { padding: 10px 0; border-top: 1px solid #f0ebe3; }
    .ex-dim-h { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 5px; font-size: 13px; }
    .ex-dim-h i { font-style: normal; font-size: 11px; font-weight: 500; color: #8a847c; }
    .ex-track { position: relative; height: 4px; background: #ebe6df; border-radius: 999px; overflow: hidden; margin-bottom: 4px; }
    .ex-fill { height: 100%; border-radius: inherit; }
    .ex-mid { position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: rgba(0,0,0,0.22); }
    .ex-sub { margin-bottom: 10px; }
    .ex-sub-t { margin: 0 0 2px; font-size: 12.5px; font-weight: 700; }
    .ex-tip { margin: 0 0 12px; padding: 10px; background: #faf8f5; border-radius: 12px; border: 1px solid #f0ebe3; }
    .ex-tip-h { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: baseline; margin-bottom: 4px; }
    .ex-tip-h span { font-size: 11px; font-weight: 700; color: #5f8f74; }
    .ex-tip-h b { font-size: 13px; flex: 1; }
    .ex-mark { font-size: 10px; font-weight: 700; color: #5f8f74; }
    .ex-steps { margin: 4px 0 0; padding-left: 1.1rem; font-size: 12px; line-height: 1.55; }
    .ex-alt { margin: 6px 0 0; font-size: 11px; color: #6b6560; line-height: 1.5; }
    .ex-foot { margin-top: 14px; padding-top: 10px; border-top: 1px solid #ebe6df; font-size: 11px; color: #6b6560; line-height: 1.55; }
    .ex-foot-t { font-weight: 700; color: #1a1816; margin: 0 0 6px; font-size: 12px; }
    .ex-foot p { margin: 0 0 8px; }
    .ex-local { padding-top: 8px; border-top: 1px solid #ebe6df; }
  `;
  host.appendChild(style);
}

export async function downloadReportImage(report, { sample = false } = {}) {
  const host = buildExportNode(report, { sample });
  injectExportStyles(host);
  document.body.appendChild(host);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const card = host.querySelector('.report-export-card');
  try {
    const canvas = await html2canvas(card, {
      backgroundColor: '#f3f1ec',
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
    a.href = url;
    a.download = `关系五维-完整报告-${new Date().toISOString().slice(0, 10)}.png`;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    host.remove();
  }
}
