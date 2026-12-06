import { contextQuestions } from './data/contextQuestions.js';
import { ipipItems, LIKERT } from './data/ipip50.js';
import { REDEEM_HASH_SET } from './data/redeemHashes.js';
import { scoreIpip50 } from './scoring.js';
import { buildReport } from './report.js';
import { downloadReportImage } from './exportReport.js';
import {
  isUnlockRemembered,
  rememberUnlock,
  verifyRedeemCode,
} from './redeem.js';

const IPIP_PAGE_SIZE = 5;

const state = {
  step: 'home', // home | redeem | context | ipip | report
  contextIndex: 0,
  contextAnswers: {},
  ipipPage: 0,
  ipipAnswers: {},
  report: null,
  sample: false,
  exporting: false,
  reportPage: 0,
  redeemInput: '',
  redeemError: '',
  redeemBusy: false,
};

function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mount(root, { scroll = true } = {}) {
  root.innerHTML = '';
  root.appendChild(render());
  bind(root);
  if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
}

function updateLikertSelection(input) {
  const group = input.closest('.likert');
  if (!group) return;
  const value = input.value;
  group.querySelectorAll('.likert-opt').forEach((lab) => {
    const on = lab.querySelector('input')?.value === value;
    lab.classList.toggle('selected', on);
  });
}

function updateOptionSelection(input) {
  const wrap = input.closest('.options');
  if (!wrap) return;
  wrap.querySelectorAll('.option').forEach((lab) => {
    const box = lab.querySelector('input');
    lab.classList.toggle('selected', Boolean(box?.checked));
  });
}

function refreshIpipNextButton(root) {
  const btn = root.querySelector('[data-action="ipip-next"]');
  if (!btn) return;
  const start = state.ipipPage * IPIP_PAGE_SIZE;
  const pageItems = ipipItems.slice(start, start + IPIP_PAGE_SIZE);
  btn.disabled = !pageItems.every((it) => state.ipipAnswers[it.id] != null);
}

function refreshContextNextButton(root) {
  const btn = root.querySelector('[data-action="ctx-next"]');
  if (!btn) return;
  const q = contextQuestions[state.contextIndex];
  btn.disabled = !isContextAnswered(q);
}

function render() {
  const isReport = state.step === 'report';
  const shell = el(
    isReport
      ? `<div class="shell shell--report">
    <main class="main" id="main"></main>
  </div>`
      : `<div class="shell">
    <header class="topbar">
      <div class="brand">关系五维</div>
      <span class="badge soft" title="本地计分">本地计分 · 不上传</span>
    </header>
    <main class="main" id="main"></main>
    <footer class="site-footer">
      <p>题目来自公有领域 IPIP（<a href="https://ipip.ori.org" target="_blank" rel="noopener">ipip.ori.org</a>），基于大五人格模型（Goldberg, 1992）。中文题目为产品译本，并非官方 NEO 量表。本测试不是心理诊断，也不能预测关系成败。</p>
    </footer>
  </div>`,
  );

  const main = shell.querySelector('#main');
  if (state.step === 'home') main.appendChild(renderHome());
  else if (state.step === 'redeem') main.appendChild(renderRedeem());
  else if (state.step === 'context') main.appendChild(renderContext());
  else if (state.step === 'ipip') main.appendChild(renderIpip());
  else if (state.step === 'report') main.appendChild(renderReport());
  return shell;
}

function renderHome() {
  const unlocked = isUnlockRemembered();
  return el(`<section class="card home">
    <p class="eyebrow">自我探索 · 感情与相处</p>
    <h1>看清你在感情和相处里的模式</h1>
    <p class="lead">大约 8–10 分钟。先答 8 道情境题，再答 50 道人格题，完成后在浏览器本地生成「关系五维 · 完整报告」，并可保存报告长图。</p>
    <ul class="bullets">
      <li>作答与计分全部在本地完成，不上传答案，不设账号</li>
      <li>理论来源：大五人格；题目来自公有领域 IPIP（Goldberg, 1992）</li>
      <li>这是自我探索工具，不是心理诊断，也不能预测一段关系会不会成功</li>
      <li>完整测评需要兑换码；「查看示例报告」可免费预览版式与结构</li>
    </ul>
    <div class="nav-row">
      <button type="button" class="btn primary" data-action="start">${unlocked ? '开始测评' : '输入兑换码并开始'}</button>
      <button type="button" class="btn ghost" data-action="sample">查看示例报告</button>
    </div>
    <p class="hint">${unlocked ? '本机已兑换过，可直接开始完整测评。' : '购买后会收到兑换码（形如 GXW-XXXX-XXXX）。示例报告不用兑换码，用的是预设作答，方便先看版式，不是你的结果。'}</p>
  </section>`);
}

function renderRedeem() {
  const busy = state.redeemBusy;
  const err = state.redeemError
    ? `<p class="redeem-error" role="alert">${escapeHtml(state.redeemError)}</p>`
    : '';
  return el(`<section class="card redeem">
    <p class="eyebrow">完整测评</p>
    <h1 class="q-title">输入兑换码</h1>
    <p class="lead">兑换成功后，本机浏览器会记住状态，刷新一般不必重输。示例报告仍可从首页免费查看。</p>
    <label class="redeem-label" for="redeem-code">兑换码</label>
    <input id="redeem-code" class="redeem-input" type="text" name="redeem" autocomplete="one-time-code" spellcheck="false" placeholder="GXW-XXXX-XXXX" value="${escapeHtml(state.redeemInput || '')}" ${busy ? 'disabled' : ''} />
    ${err}
    <p class="hint">不区分大小写，多打的空格不要紧。当前为静态站前端校验：无法在服务端作废单码，请勿把码发到公开评论。</p>
    <div class="nav-row">
      <button type="button" class="btn ghost" data-action="redeem-back" ${busy ? 'disabled' : ''}>返回</button>
      <button type="button" class="btn primary" data-action="redeem-submit" ${busy ? 'disabled' : ''}>${busy ? '校验中…' : '确认兑换'}</button>
    </div>
  </section>`);
}

function renderContext() {
  const q = contextQuestions[state.contextIndex];
  const progress = (state.contextIndex / contextQuestions.length) * 100;
  const current = state.contextAnswers[q.id];
  const selected = q.multi
    ? Array.isArray(current)
      ? current
      : []
    : current
      ? [current]
      : [];

  const options = q.options
    .map((opt) => {
      const checked = selected.includes(opt);
      const inputType = q.multi ? 'checkbox' : 'radio';
      return `<label class="option ${checked ? 'selected' : ''}">
        <input type="${inputType}" name="${q.id}" value="${escapeHtml(opt)}" ${checked ? 'checked' : ''} />
        <span>${escapeHtml(opt)}</span>
      </label>`;
    })
    .join('');

  const canNext = q.multi
    ? selected.length >= 1 && selected.length <= q.maxSelect
    : selected.length === 1;

  return el(`<section class="card">
    <div class="progress" role="progressbar" aria-valuenow="${state.contextIndex}" aria-valuemin="0" aria-valuemax="${contextQuestions.length}">
      <div class="progress-bar" style="width:${progress}%"></div>
    </div>
    <p class="step-label">情境题 ${state.contextIndex + 1} / ${contextQuestions.length}</p>
    <h2 class="q-title">${escapeHtml(q.text)}</h2>
    ${q.multi ? `<p class="hint">最多选 ${q.maxSelect} 项</p>` : ''}
    <div class="options" data-qid="${q.id}" data-multi="${q.multi ? '1' : '0'}" data-max="${q.maxSelect}">
      ${options}
    </div>
    <div class="nav-row">
      <button type="button" class="btn ghost" data-action="ctx-back" ${state.contextIndex === 0 ? 'disabled' : ''}>上一题</button>
      <button type="button" class="btn primary" data-action="ctx-next" ${canNext ? '' : 'disabled'}>${state.contextIndex === contextQuestions.length - 1 ? '进入人格题' : '下一题'}</button>
    </div>
  </section>`);
}

function renderIpip() {
  const start = state.ipipPage * IPIP_PAGE_SIZE;
  const pageItems = ipipItems.slice(start, start + IPIP_PAGE_SIZE);
  const totalPages = Math.ceil(ipipItems.length / IPIP_PAGE_SIZE);
  const answered = Object.keys(state.ipipAnswers).length;
  const progress = (answered / ipipItems.length) * 100;

  const blocks = pageItems
    .map((item) => {
      const val = state.ipipAnswers[item.id];
      const scales = LIKERT.map(
        (l) => `<label class="likert-opt ${val === l.value ? 'selected' : ''}">
          <input type="radio" name="ipip-${item.id}" value="${l.value}" ${val === l.value ? 'checked' : ''} />
          <span class="likert-label">${l.label}</span>
        </label>`,
      ).join('');
      return `<div class="ipip-item" data-item="${item.id}">
        <p class="ipip-stem" id="ipip-stem-${item.id}">${item.id}. ${escapeHtml(item.zh)}</p>
        <div class="likert" role="radiogroup" aria-labelledby="ipip-stem-${item.id}">${scales}</div>
      </div>`;
    })
    .join('');

  const pageComplete = pageItems.every((it) => state.ipipAnswers[it.id] != null);
  const isLast = state.ipipPage === totalPages - 1;

  return el(`<section class="card">
    <div class="progress" role="progressbar" aria-valuenow="${answered}" aria-valuemin="0" aria-valuemax="${ipipItems.length}">
      <div class="progress-bar" style="width:${progress}%"></div>
    </div>
    <p class="step-label">人格题 ${start + 1}–${Math.min(start + IPIP_PAGE_SIZE, ipipItems.length)} / ${ipipItems.length}</p>
    <p class="hint">请按你平时的自己来答，而不是理想中的自己；可以相对同龄人来看。</p>
    <div class="ipip-list">${blocks}</div>
    <div class="nav-row">
      <button type="button" class="btn ghost" data-action="ipip-back">${state.ipipPage === 0 ? '返回情境题' : '上一页'}</button>
      <button type="button" class="btn primary" data-action="ipip-next" ${pageComplete ? '' : 'disabled'}>${isLast ? '生成报告' : '下一页'}</button>
    </div>
  </section>`);
}

function renderReport() {
  const r = state.report;
  const page = Math.max(0, Math.min(3, state.reportPage || 0));
  const exportLabel = state.exporting ? '正在生成图片…' : '保存报告图';
  const sampleNote = state.sample ? ' · 示例' : '';
  const dimColors = {
    E: '#5b7c99',
    A: '#5f8f74',
    C: '#8a7355',
    ES: '#9a6b7c',
    O: '#6f6a95',
  };

  const sectionParas = (section) =>
    (section.paragraphs || [])
      .map(
        (p) => `<div class="subsec">
        ${p.title ? `<h3 class="subsec-title">${escapeHtml(p.title)}</h3>` : ''}
        <p>${escapeHtml(p.text)}</p>
      </div>`,
      )
      .join('');

  const comboParas = (r.combo?.paragraphs || [])
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');

  const tips = (r.suggestions || [])
    .map((s, i) => {
      const steps = (s.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('');
      const mark = s.firstTry ? `<span class="tip-mark">可以先试的一步</span>` : '';
      const alt = s.alt ? `<p class="tip-alt">${escapeHtml(s.alt)}</p>` : '';
      return `<article class="tip-card-ui">
        <header class="tip-head">
          <span class="tip-n">${String(i + 1).padStart(2, '0')}</span>
          <h3 class="tip-title">${escapeHtml(s.title)}</h3>
          ${mark}
        </header>
        <p class="tip-why"><span class="dim-label">为何适合你</span>${escapeHtml(s.why)}</p>
        <p class="dim-label">可以怎么做</p>
        <ol class="tip-steps">${steps}</ol>
        ${alt}
      </article>`;
    })
    .join('');

  const how = (r.howToRead || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('');

  const guideCards = (r.guideModules || [])
    .map(
      (m) => `<article class="guide-card tone-${escapeHtml(m.tone || 'mint')}">
      <h3>${escapeHtml(m.title)}</h3>
      <p>${escapeHtml(m.blurb)}</p>
    </article>`,
    )
    .join('');

  const topHint = (r.keywordFactors || [])
    .slice(0, 2)
    .map((f) => `${f.name}${f.high ? '偏高' : '偏低'}`)
    .join('、');

  // 五段弧：不合成总分，只表示各维相对中点的偏离强度
  const circ = 2 * Math.PI * 60;
  const seg = circ * (58 / 360);
  const arcs = (r.dimensions || [])
    .map((d, i) => {
      const color = dimColors[d.id] || '#6b6560';
      const rot = -90 + i * 72;
      const op = (0.4 + Math.abs(d.position - 0.5) * 1.15).toFixed(2);
      return `<circle cx="90" cy="90" r="60" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${seg.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(${rot} 90 90)" opacity="${op}"></circle>`;
    })
    .join('');

  const dashCards = (r.dimensions || [])
    .map((d) => {
      const color = dimColors[d.id] || '#6b6560';
      const pct = (d.position * 100).toFixed(1);
      return `<article class="dash-card">
        <p class="dash-name">${escapeHtml(d.name)}</p>
        <p class="dash-score" style="color:${color}">${d.score}<span class="dash-denom">/50</span></p>
        <p class="dash-level">${escapeHtml(d.level)}</p>
        <div class="dash-bar" aria-hidden="true"><span style="width:${pct}%;background:${color}"></span><i class="dash-mid"></i></div>
      </article>`;
    })
    .join('');

  const portraitCard = (side) => {
    if (!side) return '';
    const rows = (side.rows || [])
      .map(
        (row) => `<div class="portrait-row">
        <span class="portrait-label">${escapeHtml(row.label)}</span>
        <span class="portrait-value">${escapeHtml(row.value)}</span>
      </div>`,
      )
      .join('');
    return `<article class="portrait-card">
      <header class="portrait-head">
        <span class="portrait-tag">${escapeHtml(side.tag || '')}</span>
        <h3>${escapeHtml(side.title || '')}</h3>
      </header>
      <div class="portrait-rows">${rows}</div>
    </article>`;
  };

  const dimsDetail = (r.dimensions || [])
    .map((d) => {
      const color = dimColors[d.id] || '#6b6560';
      const pct = (d.position * 100).toFixed(1);
      return `<article class="detail-card dim-detail">
        <header class="dim-head">
          <h3 class="dim-name">${escapeHtml(d.name)}</h3>
          <div class="dim-scoreblock">
            <span class="dim-score" style="color:${color}">${d.score}</span>
            <span class="dim-score-meta"><span class="dim-denom">/ 50</span><span class="dim-level">${escapeHtml(d.level)}</span></span>
          </div>
        </header>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div><div class="bar-mid"></div></div>
        <p class="dim-label">在关系里通常意味着什么</p>
        <p class="dim-meaning">${escapeHtml(d.meaning)}</p>
        <div class="dim-split">
          <div><p class="dim-label">可能的优势</p><p class="dim-note">${escapeHtml(d.strength)}</p></div>
          <div><p class="dim-label">需要留意</p><p class="dim-note">${escapeHtml(d.watch)}</p></div>
        </div>
        ${d.scene ? `<p class="dim-label">在相处里的具体样子</p><p class="dim-scene">${escapeHtml(d.scene)}</p>` : ''}
      </article>`;
    })
    .join('');

  const sectionCard = (id, title, body) => `
    <section class="detail-card" id="${id}">
      <h2 class="detail-h2">${title}</h2>
      ${body}
    </section>`;

  const pageGuide = `
    <section class="report-page" data-page="0">
      <div class="page-inner">
        <span class="page-chip">这份报告看什么</span>
        <h1 class="page-title">六块内容，把相处模式说清楚</h1>
        <p class="page-sub">覆盖靠近、冲突、节奏与可试用的小行动 · 不作诊断</p>
        <div class="guide-grid">${guideCards}</div>
        <div class="page-tip">
          <strong>可以先盯这里</strong>
          <span>${topHint ? `这次更偏离中点的是「${escapeHtml(topHint)}」，总览页会先给你分数卡片。` : '下一页先看五维位置，再看双画像。'}</span>
        </div>
      </div>
    </section>`;

  const pageDash = `
    <section class="report-page" data-page="1">
      <div class="page-inner">
        <h1 class="page-title keyword-display">${escapeHtml(r.keyword)}</h1>
        <p class="page-sub lead-one">${escapeHtml(r.keywordLead || '')}</p>
        <div class="radar-wrap" aria-hidden="true">
          <svg class="radar-svg" viewBox="0 0 180 180" width="180" height="180">
            <circle cx="90" cy="90" r="70" fill="none" stroke="#ebe6df" stroke-width="10"></circle>
            ${arcs}
            <circle cx="90" cy="90" r="48" fill="#fff"></circle>
            <text x="90" y="86" text-anchor="middle" fill="#1a1816" font-size="13" font-weight="700">${escapeHtml((r.keyword || '').slice(0, 6))}</text>
            <text x="90" y="104" text-anchor="middle" fill="#8a847c" font-size="10">五维轮廓</text>
          </svg>
          <p class="radar-note">环上五段表示各维相对中点的位置 · 不是把五维加成一个总分</p>
        </div>
        <div class="dash-grid">${dashCards}</div>
        <p class="page-foot-note">分数范围 10–50，中点 30；位置条不是常模百分位。</p>
      </div>
    </section>`;

  const portraits = r.portraits || {};
  const pagePortrait = `
    <section class="report-page" data-page="2">
      <div class="page-inner">
        <div class="page-title-row">
          <span class="page-rule"></span>
          <h1 class="page-title center">${escapeHtml(portraits.title || '你的关系双画像')}</h1>
          <span class="page-rule"></span>
        </div>
        <div class="portrait-grid">
          ${portraitCard(portraits.left)}
          ${portraitCard(portraits.right)}
        </div>
      </div>
    </section>`;

  const brief = r.contextBrief || {};
  const pageDetail = `
    <section class="report-page report-page--scroll" data-page="3">
      <div class="page-inner detail-flow">
        <header class="detail-top">
          <p class="detail-kicker">完整解读 · ${escapeHtml(r.generatedAt || '')}${sampleNote}</p>
          <h1 class="page-title">${escapeHtml(r.keyword)}</h1>
          <p class="detail-explain">${escapeHtml(r.keywordExplain || '')}</p>
          <dl class="meta-pills">
            ${brief.status ? `<div><dt>感情状态</dt><dd>${escapeHtml(brief.status)}</dd></div>` : ''}
            ${brief.focus ? `<div><dt>这次对照</dt><dd>${escapeHtml(brief.focus)}</dd></div>` : ''}
            ${brief.stuck ? `<div><dt>此刻卡点</dt><dd>${escapeHtml(brief.stuck)}</dd></div>` : ''}
          </dl>
        </header>

        ${r.overview?.points?.length ? `<section class="detail-card">
          <h2 class="detail-h2">${escapeHtml(r.overview.title || '这次报告建议你先抓住的三点')}</h2>
          <ol class="overview-list">${r.overview.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol>
        </section>` : ''}

        ${sectionCard('sec-read', '如何阅读这份报告', `<ul class="how-read">${how}</ul>`)}
        ${sectionCard('sec-dims', '五维分数与关系含义', `<p class="hint">条形中点对应量表 30 分。</p><div class="dim-list">${dimsDetail}</div>`)}
        ${sectionCard('sec-combo', escapeHtml(r.combo?.title || '突出组合解读'), `<div class="prose-block">${comboParas}</div>`)}
        ${sectionCard('sec-close', escapeHtml(r.closeness?.title || '靠近与后退'), `<div class="prose-block">${sectionParas(r.closeness || {})}</div>`)}
        ${sectionCard('sec-conflict', escapeHtml(r.conflict?.title || '吵架或冲突时容易怎样'), `<div class="prose-block">${sectionParas(r.conflict || {})}</div>`)}
        ${sectionCard('sec-commit', escapeHtml(r.commitment?.title || '对承诺和节奏的需求'), `<div class="prose-block">${sectionParas(r.commitment || {})}</div>`)}
        ${sectionCard('sec-other', escapeHtml(r.otherView?.title || '和你相处的人可能会感受到什么'), `<div class="prose-block">${sectionParas(r.otherView || {})}</div>`)}
        ${sectionCard(
          'sec-tips',
          '针对这次卡点的建议',
          `<p class="hint">卡点「${escapeHtml(r.stuckLabel || '')}」· 建议偏向「${escapeHtml(r.preferLabel || '')}」${r.noPartner ? ' · 写给你自己的模式' : ''}</p>
          <div class="tip-list">${tips}</div>
          ${r.weekSignals?.items?.length ? `<div class="week-signals"><h3 class="week-signals-title">${escapeHtml(r.weekSignals.title || '本周可以先观察的信号')}</h3><ul>${r.weekSignals.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul></div>` : ''}`,
        )}
        ${sectionCard('sec-closeout', escapeHtml(r.closing?.title || '收束'), `<div class="prose-block">${sectionParas(r.closing || {})}</div>`)}
        <section class="detail-card disclaimer" id="sec-method">
          <h2 class="detail-h2">方法与声明</h2>
          <p>题目来自公有领域 IPIP（<a href="https://ipip.ori.org" target="_blank" rel="noopener">https://ipip.ori.org</a>），基于大五人格模型（Goldberg, 1992）。本测试是自我探索参考，不是心理诊断，也不能预测一段关系是否成功。中文题目为产品译本，并非官方 NEO 量表。</p>
          <p class="report-footnote">${escapeHtml(r.disclaimer?.local || '作答仅存于本机 · 关系五维完整报告')}</p>
        </section>
      </div>
    </section>`;

  return el(`<div class="report-stage">
    <div class="report-toolbar no-print">
      <button type="button" class="btn primary" data-action="save-image" ${state.exporting ? 'disabled' : ''}>${exportLabel}</button>
      <button type="button" class="btn ghost" data-action="print">打印</button>
      <button type="button" class="btn ghost" data-action="restart">重新测评</button>
    </div>
    <p class="report-toolbar-hint no-print">作答仅存于本机。可左右滑动或点页码查看 · 「保存报告图」生成本机长图。</p>

    <div class="report-pager no-print" aria-label="报告分页">
      <button type="button" class="pager-btn" data-action="report-prev" ${page === 0 ? 'disabled' : ''}>上一页</button>
      <div class="pager-dots">
        ${[0, 1, 2, 3]
          .map(
            (i) =>
              `<button type="button" class="pager-dot${i === page ? ' is-on' : ''}" data-action="report-goto" data-page="${i}" aria-label="第 ${i + 1} 页">${i + 1}/4</button>`,
          )
          .join('')}
      </div>
      <button type="button" class="pager-btn" data-action="report-next" ${page === 3 ? 'disabled' : ''}>下一页</button>
    </div>

    <div class="report-deck" data-page="${page}">
      <div class="report-track" style="transform:translateX(-${page * 100}%)">
        ${pageGuide}
        ${pageDash}
        ${pagePortrait}
        ${pageDetail}
      </div>
    </div>
  </div>`);
}

function bind(root) {
  if (root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  root.addEventListener('click', (e) => {
    const opt = e.target.closest('.likert-opt, .option');
    if (opt && !e.target.closest('[data-action]')) {
      const input = opt.querySelector('input');
      if (input && !input.disabled) {
        if (input.type === 'radio' && !input.checked) {
          input.checked = true;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    }

    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;

    if (action === 'start') {
      state.sample = false;
      state.redeemError = '';
      if (isUnlockRemembered()) {
        beginAssessment();
      } else {
        state.step = 'redeem';
        state.redeemInput = state.redeemInput || '';
        mount(document.getElementById('app'));
      }
    } else if (action === 'sample') {
      loadSampleReport();
    } else if (action === 'redeem-back') {
      state.step = 'home';
      state.redeemError = '';
      state.redeemBusy = false;
      mount(document.getElementById('app'));
    } else if (action === 'redeem-submit') {
      void handleRedeemSubmit();
    } else if (action === 'ctx-back') {
      if (state.contextIndex > 0) state.contextIndex -= 1;
      mount(document.getElementById('app'));
    } else if (action === 'ctx-next') {
      const q = contextQuestions[state.contextIndex];
      if (!isContextAnswered(q)) return;
      if (state.contextIndex < contextQuestions.length - 1) {
        state.contextIndex += 1;
      } else {
        state.step = 'ipip';
        state.ipipPage = 0;
      }
      mount(document.getElementById('app'));
    } else if (action === 'ipip-back') {
      if (state.ipipPage === 0) {
        state.step = 'context';
        state.contextIndex = contextQuestions.length - 1;
      } else {
        state.ipipPage -= 1;
      }
      mount(document.getElementById('app'));
    } else if (action === 'ipip-next') {
      const start = state.ipipPage * IPIP_PAGE_SIZE;
      const pageItems = ipipItems.slice(start, start + IPIP_PAGE_SIZE);
      if (!pageItems.every((it) => state.ipipAnswers[it.id] != null)) return;
      const totalPages = Math.ceil(ipipItems.length / IPIP_PAGE_SIZE);
      if (state.ipipPage < totalPages - 1) {
        state.ipipPage += 1;
        mount(document.getElementById('app'));
      } else {
        finish();
      }
    } else if (action === 'report-prev') {
      state.reportPage = Math.max(0, (state.reportPage || 0) - 1);
      mount(document.getElementById('app'), { scroll: true });
    } else if (action === 'report-next') {
      state.reportPage = Math.min(3, (state.reportPage || 0) + 1);
      mount(document.getElementById('app'), { scroll: true });
    } else if (action === 'report-goto') {
      const p = Number(btn.dataset.page);
      if (!Number.isNaN(p)) state.reportPage = Math.max(0, Math.min(3, p));
      mount(document.getElementById('app'), { scroll: true });
    } else if (action === 'restart') {
      Object.assign(state, {
        step: 'home',
        contextIndex: 0,
        contextAnswers: {},
        ipipPage: 0,
        ipipAnswers: {},
        report: null,
        sample: false,
        exporting: false,
        reportPage: 0,
        redeemError: '',
        redeemBusy: false,
      });
      mount(document.getElementById('app'));
    } else if (action === 'print') {
      window.print();
    } else if (action === 'save-image') {
      void handleSaveImage();
    }
  });

  root.addEventListener('input', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.id === 'redeem-code') {
      state.redeemInput = input.value;
      if (state.redeemError) state.redeemError = '';
    }
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.id !== 'redeem-code') return;
    e.preventDefault();
    void handleRedeemSubmit();
  });

  root.addEventListener('change', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement)) return;

    if (input.name && input.name.startsWith('ipip-')) {
      const id = Number(input.name.replace('ipip-', ''));
      state.ipipAnswers[id] = Number(input.value);
      updateLikertSelection(input);
      refreshIpipNextButton(root);
      return;
    }

    const wrap = input.closest('.options');
    if (!wrap) return;
    const qid = wrap.dataset.qid;
    const multi = wrap.dataset.multi === '1';
    const max = Number(wrap.dataset.max);

    if (multi) {
      let selected = Array.from(wrap.querySelectorAll('input:checked')).map((i) => i.value);
      if (selected.length > max) {
        input.checked = false;
        selected = Array.from(wrap.querySelectorAll('input:checked')).map((i) => i.value);
      }
      state.contextAnswers[qid] = selected;
    } else {
      state.contextAnswers[qid] = input.value;
    }
    updateOptionSelection(input);
    refreshContextNextButton(root);
  });
}

async function handleSaveImage() {
  if (!state.report || state.exporting) return;
  state.exporting = true;
  mount(document.getElementById('app'));
  try {
    await downloadReportImage(state.report, { sample: state.sample });
  } catch (err) {
    console.error(err);
    window.alert('报告图生成失败，请换用较新的浏览器重试，或改用「打印」。');
  } finally {
    state.exporting = false;
    mount(document.getElementById('app'));
  }
}

function isContextAnswered(q) {
  const v = state.contextAnswers[q.id];
  if (q.multi) return Array.isArray(v) && v.length >= 1 && v.length <= q.maxSelect;
  return typeof v === 'string' && v.length > 0;
}

function loadSampleReport() {
  state.sample = true;
  state.contextAnswers = {
    q1: '恋爱中',
    q2: '正在进行中的这段',
    q3: '一吵架就很想靠近，或很想躲开，事后又后悔',
    q4: '想躲开，暂时不想面对',
    q5: ['稳定和安心', '被理解、被看见'],
    q6: '我或对方很容易不安、想确认',
    q7: '我在关系里通常是什么模式',
    q8: '吵架和沟通时，当下可以怎么做',
  };
  const answers = {};
  for (const item of ipipItems) {
    if (item.factor === 'ES') answers[item.id] = item.keyed === '-' ? 5 : 1;
    else if (item.factor === 'A') answers[item.id] = item.keyed === '+' ? 5 : 1;
    else answers[item.id] = 3;
  }
  state.ipipAnswers = answers;
  finish();
}

function beginAssessment() {
  state.sample = false;
  state.step = 'context';
  state.contextIndex = 0;
  state.contextAnswers = {};
  state.ipipPage = 0;
  state.ipipAnswers = {};
  state.report = null;
  state.reportPage = 0;
  state.redeemError = '';
  state.redeemBusy = false;
  mount(document.getElementById('app'));
}

async function handleRedeemSubmit() {
  if (state.redeemBusy) return;
  state.redeemBusy = true;
  state.redeemError = '';
  mount(document.getElementById('app'), { scroll: false });
  try {
    const result = await verifyRedeemCode(state.redeemInput, REDEEM_HASH_SET);
    if (!result.ok) {
      state.redeemError =
        result.reason === 'format'
          ? '兑换码格式不对。请检查是否为 GXW-XXXX-XXXX（不含字母 O/I 与数字 0/1）。'
          : '兑换码无效。请核对后重试；如刚购买，把订单截图发给卖家即可。';
      return;
    }
    rememberUnlock();
    beginAssessment();
  } catch (err) {
    console.error(err);
    state.redeemError = '校验失败，请换个浏览器重试，或稍后再试。';
  } finally {
    state.redeemBusy = false;
    if (state.step === 'redeem') mount(document.getElementById('app'), { scroll: false });
  }
}

function finish() {
  const scores = scoreIpip50(state.ipipAnswers);
  state.report = buildReport({ scores, contextAnswers: state.contextAnswers });
  state.step = 'report';
  state.exporting = false;
  state.reportPage = 0;
  mount(document.getElementById('app'));
}
