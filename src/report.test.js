import { describe, it, expect } from 'vitest';
import { scoreIpip50 } from './scoring.js';
import { buildReport } from './report.js';
import { ipipItems } from './data/ipip50.js';

function answersForSample() {
  const answers = {};
  for (const item of ipipItems) {
    if (item.factor === 'ES') answers[item.id] = item.keyed === '-' ? 5 : 1;
    else if (item.factor === 'A') answers[item.id] = item.keyed === '+' ? 5 : 1;
    else answers[item.id] = 3;
  }
  return answers;
}

function bodyLen(report) {
  const chunks = [
    report.keywordExplain,
    ...(report.overview?.points || []),
    ...(report.howToRead || []),
    ...(report.dimensions || []).flatMap((d) => [d.meaning, d.strength, d.watch, d.scene]),
    ...(report.combo?.paragraphs || []),
    ...(report.closeness?.paragraphs || []).map((p) => p.text),
    ...(report.conflict?.paragraphs || []).map((p) => p.text),
    ...(report.commitment?.paragraphs || []).map((p) => p.text),
    ...(report.otherView?.paragraphs || []).map((p) => p.text),
    ...(report.suggestions || []).flatMap((s) => [s.why, ...(s.steps || []), s.alt]),
    ...(report.weekSignals?.items || []),
    ...(report.closing?.paragraphs || []).map((p) => p.text),
  ];
  return chunks.join('').length;
}

const sampleContext = {
  q1: '恋爱中',
  q2: '正在进行中的这段',
  q3: '一吵架就很想靠近，或很想躲开，事后又后悔',
  q4: '想躲开，暂时不想面对',
  q5: ['稳定和安心', '被理解、被看见'],
  q6: '我或对方很容易不安、想确认',
  q7: '我在关系里通常是什么模式',
  q8: '吵架和沟通时，当下可以怎么做',
};

const noPartnerContext = {
  ...sampleContext,
  q1: '单身，暂时没在发展一段关系',
  q2: '还没有具体对象，先看我自己在关系里的模式',
  q3: '安全感不够，会反复确认对方的态度',
  q6: '暂时没有具体的人，先跳过这题',
  q8: '怎么跟自己这类性格相处，少一点内耗',
};

const distanceContext = {
  ...sampleContext,
  q3: '想要的距离不一样，一个要近、一个要远',
  q4: '希望马上把事情谈清楚',
  q5: ['足够的空间和自由', '经常的陪伴和热络'],
  q6: '靠近时觉得喘不过气，或觉得对方难以靠近',
  q7: '我和现在（或最近）这个人，可能哪里合、哪里拧',
  q8: '怎么判断这段关系是该调整，还是该重新衡量',
};

describe('buildReport full formal report', () => {
  it('builds keyword, thick dimensions, combo, and structured suggestions', () => {
    const scores = scoreIpip50(answersForSample());
    const report = buildReport({
      scores,
      contextAnswers: sampleContext,
      generatedAt: '2026-12-06',
    });

    expect(report.title).toBe('关系五维 · 完整报告');
    expect(report.generatedAt).toBe('2026-12-06');
    expect(report.keyword).toBe('高敏感的温和派');
    expect(report.keywordExplain.length).toBeGreaterThan(40);
    expect(report.keywordFactors.length).toBeGreaterThanOrEqual(2);

    expect(report.contextBrief.summary).toContain('恋爱中');
    expect(report.contextBrief.stuck).toContain('吵架');
    expect(report.howToRead.length).toBeGreaterThanOrEqual(3);

    expect(report.dimensions).toHaveLength(5);
    for (const d of report.dimensions) {
      expect(d.meaning.length).toBeGreaterThan(40);
      expect(d.strength.length).toBeGreaterThan(40);
      expect(d.watch.length).toBeGreaterThan(40);
      expect(d.scene.length).toBeGreaterThan(20);
      expect(d.level).toBeTruthy();
      expect(d.position).toBeGreaterThanOrEqual(0);
      expect(d.position).toBeLessThanOrEqual(1);
    }

    expect(report.overview.points).toHaveLength(3);
    expect(report.guideModules).toHaveLength(6);
    expect(report.keywordLead.length).toBeGreaterThan(10);
    expect(report.portraits.left.rows.length).toBeGreaterThanOrEqual(4);
    expect(report.portraits.right.rows.length).toBeGreaterThanOrEqual(4);
    expect(report.portraits.left.rows.every((row) => row.label && row.value)).toBe(true);
    expect(report.portraits.right.rows.some((row) => /冲突|躲开|不安|敏感/.test(row.label + row.value))).toBe(true);
    // no composite / market score fields
    expect(report.compositeScore).toBeUndefined();
    expect(JSON.stringify(report)).not.toMatch(/竞争力|市场评|感情分|综合分/);
    expect(report.combo.title).toBeTruthy();
    expect(report.combo.paragraphs.length).toBeGreaterThanOrEqual(4);

    expect(report.closeness.paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(report.conflict.paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(report.commitment.paragraphs.length).toBeGreaterThanOrEqual(2);
    expect(report.otherView.paragraphs.length).toBeGreaterThanOrEqual(2);
    expect(report.closing.paragraphs.length).toBeGreaterThanOrEqual(2);
    expect(report.weekSignals.items.length).toBeGreaterThanOrEqual(2);

    expect(report.suggestions).toHaveLength(3);
    expect(report.suggestions[0].firstTry).toBe(true);
    for (const s of report.suggestions) {
      expect(s.title.length).toBeGreaterThan(2);
      expect(s.why.length).toBeGreaterThan(40);
      expect(s.steps.length).toBeGreaterThanOrEqual(3);
      expect(s.alt.length).toBeGreaterThan(10);
    }

    expect(report.disclaimer.ipip).toContain('IPIP');
    expect(report.disclaimer.ipip).toContain('Goldberg');
    expect(report.noPartner).toBe(false);

    const n = bodyLen(report);
    expect(n).toBeGreaterThanOrEqual(3500);
    expect(n).toBeLessThanOrEqual(6000);
  });

  it('weaves q4–q7 into narrative for the sample path', () => {
    const scores = scoreIpip50(answersForSample());
    const report = buildReport({ scores, contextAnswers: sampleContext });
    const blob = [
      ...report.closeness.paragraphs.map((p) => p.text),
      ...report.conflict.paragraphs.map((p) => p.text),
      ...report.commitment.paragraphs.map((p) => p.text),
    ].join('\n');
    expect(blob).toMatch(/躲开|回来/);
    expect(blob).toMatch(/不安|确认/);
    expect(blob).toMatch(/模式/);
    expect(blob).toMatch(/稳定和安心|被理解/);
  });

  it('avoids assuming a fixed partner when q2 is self-pattern', () => {
    const scores = scoreIpip50(answersForSample());
    const report = buildReport({ scores, contextAnswers: noPartnerContext });

    expect(report.noPartner).toBe(true);
    expect(report.portraits.left.title + report.portraits.right.title).toMatch(/你/);
    expect(JSON.stringify(report.portraits)).not.toMatch(/你们这段/);
    expect(bodyLen(report)).toBeGreaterThanOrEqual(3000);
    const blob = [
      report.keywordExplain,
      ...report.closeness.paragraphs.map((p) => p.text),
      ...report.otherView.paragraphs.map((p) => p.text),
      ...report.suggestions.flatMap((s) => [s.title, s.why, ...s.steps]),
      ...report.closing.paragraphs.map((p) => p.text),
    ].join('\n');

    expect(blob).toMatch(/自己的模式|你自己|对自己/);
    expect(report.suggestions[0].why + report.suggestions.map((s) => s.steps.join('')).join('')).not.toMatch(
      /你们这段关系/,
    );
  });

  it('branches for a different stuck point without empty templates', () => {
    const scores = scoreIpip50(answersForSample());
    const report = buildReport({ scores, contextAnswers: distanceContext });
    expect(report.stuckLabel).toContain('距离');
    expect(report.conflict.paragraphs[0].text.length).toBeGreaterThan(60);
    expect(report.closeness.paragraphs.some((p) => /距离|靠近|喘/.test(p.text))).toBe(true);
    expect(report.suggestions).toHaveLength(3);
    expect(report.suggestions.every((s) => s.steps.length >= 3)).toBe(true);
    expect(bodyLen(report)).toBeGreaterThanOrEqual(3200);
  });

  it('uses all-5 fixture scores without throwing', () => {
    const scores = scoreIpip50(Object.fromEntries(ipipItems.map((i) => [i.id, 5])));
    const report = buildReport({ scores, contextAnswers: sampleContext });
    expect(report.dimensions.find((d) => d.id === 'ES').score).toBe(18);
    expect(report.suggestions).toHaveLength(3);
    expect(report.overview.points).toHaveLength(3);
  });
});
