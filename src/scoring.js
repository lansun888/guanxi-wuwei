import { ipipItems, FACTORS } from './data/ipip50.js';

const MIDPOINT = 30; // scale mid of 10–50

/**
 * Score one item response (1–5 raw Likert).
 * +keyed: keep 1–5; -keyed: reverse to 5–1.
 */
export function scoreItem(raw, keyed) {
  const v = Number(raw);
  if (!Number.isInteger(v) || v < 1 || v > 5) {
    throw new Error(`Invalid Likert response: ${raw}`);
  }
  return keyed === '+' ? v : 6 - v;
}

/**
 * @param {Record<number, number>} answers map itemId -> 1..5
 * @returns {{ E: number, A: number, C: number, ES: number, O: number }}
 */
export function scoreIpip50(answers) {
  const totals = { E: 0, A: 0, C: 0, ES: 0, O: 0 };
  for (const item of ipipItems) {
    const raw = answers[item.id];
    if (raw == null) throw new Error(`Missing answer for item ${item.id}`);
    totals[item.factor] += scoreItem(raw, item.keyed);
  }
  return totals;
}

/** Relative position on scale 10–50 (0–1), not a norm percentile. */
export function scalePosition(score) {
  return Math.min(1, Math.max(0, (score - 10) / 40));
}

export function levelLabel(score) {
  if (score >= 40) return '偏高';
  if (score <= 20) return '偏低';
  if (score >= 34) return '略高';
  if (score <= 26) return '略低';
  return '居中';
}

/**
 * Pick 2–3 factors farthest from midpoint for keyword naming.
 */
export function topDeviatingFactors(scores, n = 3) {
  return FACTORS.map((f) => ({
    id: f.id,
    name: f.name,
    score: scores[f.id],
    deviation: Math.abs(scores[f.id] - MIDPOINT),
    high: scores[f.id] >= MIDPOINT,
  }))
    .sort((a, b) => b.deviation - a.deviation || b.score - a.score)
    .slice(0, n)
    .filter((x, i) => i < 2 || x.deviation >= 4); // 3rd only if meaningfully off mid
}

/**
 * Rule-based 相处关键词 from top deviant factors.
 */
export function buildKeyword(scores) {
  const top = topDeviatingFactors(scores, 3);
  const flags = Object.fromEntries(
    FACTORS.map((f) => {
      const s = scores[f.id];
      return [f.id, s >= 34 ? 'H' : s <= 26 ? 'L' : 'M'];
    }),
  );

  // Named patterns covering common high/low combos (calm, non-mocking)
  const patterns = [
    { when: () => flags.ES === 'L' && flags.A === 'H', name: '高敏感的温和派' },
    { when: () => flags.ES === 'L' && flags.E === 'L', name: '细腻的静心观察者' },
    { when: () => flags.ES === 'L' && flags.E === 'H', name: '热情又容易上心的人' },
    { when: () => flags.ES === 'H' && flags.A === 'H', name: '稳妥的安抚型伙伴' },
    { when: () => flags.ES === 'H' && flags.C === 'H', name: '靠谱的节奏派' },
    { when: () => flags.E === 'H' && flags.O === 'H', name: '爱探索的外向连接者' },
    { when: () => flags.E === 'L' && flags.O === 'H', name: '内敛的想法丰富者' },
    { when: () => flags.E === 'L' && flags.A === 'H', name: '安静的体贴派' },
    { when: () => flags.E === 'H' && flags.A === 'H', name: '热情的亲和派' },
    { when: () => flags.C === 'H' && flags.A === 'H', name: '认真负责的照顾者' },
    { when: () => flags.C === 'H' && flags.ES === 'H', name: '有条理的定心丸' },
    { when: () => flags.C === 'L' && flags.O === 'H', name: '随性的灵感型伴侣' },
    { when: () => flags.C === 'H' && flags.E === 'L', name: '低调的规划派' },
    { when: () => flags.O === 'H' && flags.A === 'H', name: '好奇又体贴的同行者' },
    { when: () => flags.O === 'L' && flags.C === 'H', name: '务实的稳定派' },
    { when: () => flags.A === 'L' && flags.C === 'H', name: '边界清晰的务实派' },
    { when: () => flags.A === 'L' && flags.ES === 'H', name: '冷静的独立思考者' },
    { when: () => flags.E === 'H' && flags.C === 'L', name: '即兴的社交火花' },
    { when: () => flags.ES === 'L' && flags.C === 'H', name: '认真又容易紧绷的人' },
    { when: () => flags.ES === 'L' && flags.O === 'H', name: '感受细、想法多的人' },
  ];

  for (const p of patterns) {
    if (p.when()) return { name: p.name, top };
  }

  // Fallback: compose from top 2 descriptors
  const part = (f) => {
    const map = {
      E: f.high ? '外向连接' : '安静内敛',
      A: f.high ? '温和体贴' : '边界分明',
      C: f.high ? '有序认真' : '随性灵活',
      ES: f.high ? '情绪平稳' : '感受敏锐',
      O: f.high ? '开放好奇' : '务实落地',
    };
    return map[f.id];
  };
  const a = top[0];
  const b = top[1] || top[0];
  return { name: `${part(a)}的${part(b)}型`, top };
}

export { MIDPOINT, FACTORS };
