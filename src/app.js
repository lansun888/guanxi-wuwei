import { contextQuestions } from './data/contextQuestions.js';
import { ipipItems, LIKERT } from './data/ipip50.js';
import { scoreIpip50 } from './scoring.js';
import { buildReport } from './report.js';
import { downloadReportImage } from './exportReport.js';

const IPIP_PAGE_SIZE = 5;

const state = {
  step: 'home', // home | context | ipip | report
  contextIndex: 0,
  contextAnswers: {},
  ipipPage: 0,
  ipipAnswers: {},
  report: null,
  sample: false,
  exporting: false,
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
  else if (state.step === 'context') main.appendChild(renderContext());
  else if (state.step === 'ipip') main.appendChild(renderIpip());
  else if (state.step === 'report') main.appendChild(renderReport());
  return shell;
}

function renderHome() {
  return el(`<section class="card home">
    <p class="eyebrow">自我探索 · 感情与相处</p>
    <h1>看清你在感情和相处里的模式</h1>
    <p class="lead">大约 8–10 分钟。先答 8 道情境题，再答 50 道人格题，完成后在浏览器本地生成「关系五维 · 完整报告」，并可保存报告长图。</p>
    <ul class="bullets">
      <li>作答与计分全部在本地完成，不上传答案，不设账号</li>
      <li>理论来源：大五人格；题目来自公有领域 IPIP（Goldberg, 1992）</li>
      <li>这是自我探索工具，不是心理诊断，也不能预测一段关系会不会成功</li>
      <li>测完即可获得完整正式报告，并支持保存报告长图</li>
    </ul>
    <div class="nav-row">
      <button type="button" class="btn primary" data-action="start">开始测评</button>
      <button type="button" class="btn ghost" data-action="sample">查看示例报告</button>
    </div>
    <p class="hint">示例报告用的是「恋爱中、冲突后容易躲开又后悔」的预设作答，方便先看版式，不是你的结果。</p>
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
  const tocItems = [
    ['sec-read', '阅读说明'],
    ['sec-dims', '五维详解'],
    ['sec-combo', '突出组合'],
    ['sec-close', '靠近与后退'],
    ['sec-conflict', '冲突'],
    ['sec-commit', '承诺与节奏'],
    ['sec-other', '对方视角'],
    ['sec-tips', '建议'],
    ['sec-closeout', '收束'],
    ['sec-method', '方法与声明'],
  ];
  const toc = `
    <nav class="report-toc" aria-label="报告目录">
      <p class="report-toc-title">目录</p>
      <ol class="report-toc-list">
        ${tocItems
          .map(
            ([id, label], i) =>
              `<li><a class="toc-link" href="#${id}"><span class="toc-n">${String(i + 1).padStart(2, '0')}</span><span class="toc-dots" aria-hidden="true"></span><span class="toc-label">${label}</span></a></li>`,
          )
          .join('')}
      </ol>
    </nav>`;

  const scoreRows = (r.dimensions || [])
    .map((d) => {
      const pct = (d.position * 100).toFixed(1);
      return `<tr>
        <td class="score-name">${escapeHtml(d.name)}</td>
        <td class="score-num">${d.score}<span class="score-denom">/50</span></td>
        <td class="score-level">${escapeHtml(d.level)}</td>
        <td class="score-pos" aria-label="量表位置">
          <span class="mini-track"><span class="mini-fill" style="width:${pct}%"></span><span class="mini-mid"></span></span>
        </td>
      </tr>`;
    })
    .join('');

  const scoreTable = `
    <section class="score-summary" aria-label="五维分数总表">
      <div class="score-summary-head">
        <h2 class="score-summary-title">五维分数总表</h2>
        <p class="score-summary-note">分数范围 10–50，中点 30；位置条表示本量表位置，不是常模百分位。</p>
      </div>
      <table class="score-table">
        <thead>
          <tr>
            <th scope="col">维度</th>
            <th scope="col">分数</th>
            <th scope="col">等级</th>
            <th scope="col">位置</th>
          </tr>
        </thead>
        <tbody>${scoreRows}</tbody>
      </table>
    </section>`;

  const dims = r.dimensions
    .map((d) => {
      const pct = (d.position * 100).toFixed(1);
      return `<article class="dim-block">
        <header class="dim-head">
          <h3 class="dim-name">${escapeHtml(d.name)}</h3>
          <div class="dim-scoreblock" aria-label="分数 ${d.score} 分，共 50 分，${escapeHtml(d.level)}">
            <span class="dim-score">${d.score}</span>
            <span class="dim-score-meta"><span class="dim-denom">/ 50</span><span class="dim-level">${escapeHtml(d.level)}</span></span>
          </div>
        </header>
        <div class="bar-track" aria-hidden="true">
          <div class="bar-fill" style="width:${pct}%"></div>
          <div class="bar-mid" title="量表中点 30"></div>
        </div>
        <p class="dim-label">在关系里通常意味着什么</p>
        <p class="dim-meaning">${escapeHtml(d.meaning)}</p>
        <div class="dim-split">
          <div>
            <p class="dim-label">可能的优势</p>
            <p class="dim-note">${escapeHtml(d.strength)}</p>
          </div>
          <div>
            <p class="dim-label">需要留意</p>
            <p class="dim-note">${escapeHtml(d.watch)}</p>
          </div>
        </div>
        ${d.scene ? `<p class="dim-label">在相处里的具体样子</p><p class="dim-scene">${escapeHtml(d.scene)}</p>` : ''}
      </article>`;
    })
    .join('');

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
      const mark = s.firstTry
        ? `<span class="tip-mark">可以先试的一步</span>`
        : '';
      const alt = s.alt
        ? `<p class="tip-alt">${escapeHtml(s.alt)}</p>`
        : '';
      return `<article class="tip-item">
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
  const exportLabel = state.exporting ? '正在生成图片…' : '保存报告图';
  const sampleNote = state.sample ? ' · 示例' : '';

  const brief = r.contextBrief || {};
  const metaRows = [
    ['感情状态', brief.status],
    ['这次对照', brief.focus],
    ['此刻卡点', brief.stuck],
  ]
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<div class="report-meta-row"><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`,
    )
    .join('');
  const metaBlock = metaRows ? `<dl class="report-meta">${metaRows}</dl>` : '';

  const section = (num, id, title, body) => `
    <section class="report-section" id="${id}">
      <h2 class="report-h2"><span class="sec-n">${num}</span><span class="sec-title">${title}</span></h2>
      ${body}
    </section>`;

  return el(`<div class="report-stage">
    <div class="report-toolbar no-print">
      <button type="button" class="btn primary" data-action="save-image" ${state.exporting ? 'disabled' : ''}>${exportLabel}</button>
      <button type="button" class="btn ghost" data-action="print">打印</button>
      <button type="button" class="btn ghost" data-action="restart">重新测评</button>
    </div>
    <p class="report-toolbar-hint no-print">作答仅存于本机，不会上传。「保存报告图」在本机生成长图。</p>

    <article class="report-paper report">
      <header class="report-header">
        <div class="report-letterhead">
          <span class="report-product">关系五维</span>
          <span class="report-running-meta">完整报告 · ${escapeHtml(r.generatedAt || '')}${sampleNote}</span>
        </div>
        <div class="report-rule" aria-hidden="true"></div>
        <h1 class="keyword">${escapeHtml(r.keyword)}</h1>
        <p class="keyword-explain">${escapeHtml(r.keywordExplain || '')}</p>
        ${metaBlock}
      </header>

      ${r.overview?.points?.length ? `<section class="report-overview" aria-label="卷首总览">
        <h2 class="overview-title">${escapeHtml(r.overview.title || '这次报告建议你先抓住的三点')}</h2>
        <ol class="overview-list">
          ${(r.overview.points || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
        </ol>
      </section>` : ''}

      ${scoreTable}
      ${toc}

      ${section('01', 'sec-read', '如何阅读这份报告', `<ul class="how-read">${how}</ul>`)}

      ${section(
        '02',
        'sec-dims',
        '五维分数与关系含义',
        `<p class="hint">以下按维度展开说明。条形中点对应量表 30 分。</p>
      <div class="dim-list">${dims}</div>`,
      )}

      ${section(
        '03',
        'sec-combo',
        escapeHtml(r.combo?.title || '突出组合解读'),
        `<div class="prose-block">${comboParas}</div>`,
      )}

      ${section(
        '04',
        'sec-close',
        escapeHtml(r.closeness?.title || '靠近与后退'),
        `<div class="prose-block">${sectionParas(r.closeness || {})}</div>`,
      )}

      ${section(
        '05',
        'sec-conflict',
        escapeHtml(r.conflict?.title || '吵架或冲突时容易怎样'),
        `<div class="prose-block">${sectionParas(r.conflict || {})}</div>`,
      )}

      ${section(
        '06',
        'sec-commit',
        escapeHtml(r.commitment?.title || '对承诺和节奏的需求'),
        `<div class="prose-block">${sectionParas(r.commitment || {})}</div>`,
      )}

      ${section(
        '07',
        'sec-other',
        escapeHtml(r.otherView?.title || '和你相处的人可能会感受到什么'),
        `<div class="prose-block">${sectionParas(r.otherView || {})}</div>`,
      )}

      ${section(
        '08',
        'sec-tips',
        '针对这次卡点的建议',
        `<p class="hint">针对你选的卡点「${escapeHtml(r.stuckLabel || '')}」，并参考你希望建议偏「${escapeHtml(r.preferLabel || '')}」的方向。${r.noPartner ? '你选择先看自己的模式，下列建议写给你自己，不假设有固定对象。' : ''}</p>
      <div class="tip-list">${tips}</div>
      ${r.weekSignals?.items?.length ? `<div class="week-signals"><h3 class="week-signals-title">${escapeHtml(r.weekSignals.title || '本周可以先观察的信号')}</h3><ul>${r.weekSignals.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul></div>` : ''}`,
      )}

      ${section(
        '09',
        'sec-closeout',
        escapeHtml(r.closing?.title || '收束'),
        `<div class="prose-block">${sectionParas(r.closing || {})}</div>`,
      )}

      <section class="report-section disclaimer" id="sec-method">
        <h2 class="report-h2"><span class="sec-n">10</span><span class="sec-title">方法与声明</span></h2>
        <p>题目来自公有领域 IPIP（<a href="https://ipip.ori.org" target="_blank" rel="noopener">https://ipip.ori.org</a>），基于大五人格模型（Goldberg, 1992）。本测试是自我探索参考，不是心理诊断，也不能预测一段关系是否成功。中文题目为产品译本，并非官方 NEO 量表。</p>
        <p class="report-footnote">${escapeHtml(r.disclaimer?.local || '作答仅存于本机 · 关系五维完整报告')}</p>
      </section>
    </article>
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
      state.step = 'context';
      state.contextIndex = 0;
      mount(document.getElementById('app'));
    } else if (action === 'sample') {
      loadSampleReport();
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
      });
      mount(document.getElementById('app'));
    } else if (action === 'print') {
      window.print();
    } else if (action === 'save-image') {
      void handleSaveImage();
    }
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

function finish() {
  const scores = scoreIpip50(state.ipipAnswers);
  state.report = buildReport({ scores, contextAnswers: state.contextAnswers });
  state.step = 'report';
  state.exporting = false;
  mount(document.getElementById('app'));
}
