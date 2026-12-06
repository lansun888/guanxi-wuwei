import { describe, it, expect } from 'vitest';
import { scoreItem, scoreIpip50, buildKeyword } from './scoring.js';
import { ipipItems, FACTOR_ITEM_IDS } from './data/ipip50.js';

describe('IPIP-50 keying', () => {
  it('forward keyed keeps 1–5', () => {
    expect(scoreItem(1, '+')).toBe(1);
    expect(scoreItem(5, '+')).toBe(5);
  });

  it('reverse keyed maps 1→5 … 5→1', () => {
    expect(scoreItem(1, '-')).toBe(5);
    expect(scoreItem(2, '-')).toBe(4);
    expect(scoreItem(3, '-')).toBe(3);
    expect(scoreItem(4, '-')).toBe(2);
    expect(scoreItem(5, '-')).toBe(1);
  });

  it('matches official Emotional Stability key signs', () => {
    const es = ipipItems.filter((i) => i.factor === 'ES');
    const map = Object.fromEntries(es.map((i) => [i.id, i.keyed]));
    // Official: 4-, 9+, 14-, 19+, 24-, 29-, 34-, 39-, 44-, 49-
    expect(map).toEqual({
      4: '-',
      9: '+',
      14: '-',
      19: '+',
      24: '-',
      29: '-',
      34: '-',
      39: '-',
      44: '-',
      49: '-',
    });
  });

  it('has 10 items per factor', () => {
    for (const [factor, ids] of Object.entries(FACTOR_ITEM_IDS)) {
      expect(ids).toHaveLength(10);
      const items = ipipItems.filter((i) => i.factor === factor);
      expect(items.map((i) => i.id).sort((a, b) => a - b)).toEqual([...ids].sort((a, b) => a - b));
    }
  });
});

describe('reproducible scoring fixture', () => {
  /**
   * Fixture: answer every item with raw Likert = 5 ("非常准确").
   * +keyed contributes 5; -keyed contributes 1.
   * Per factor expected score = 5*(#plus) + 1*(#minus).
   *
   * E: + on 1,11,21,31,41 (5); - on 6,16,26,36,46 (5) → 5*5 + 5*1 = 30
   * A: + on 7,17,27,37,42,47 (6); - on 2,12,22,32 (4) → 6*5 + 4*1 = 34
   * C: + on 3,13,23,33,43,48 (6); - on 8,18,28,38 (4) → 34
   * ES:+ on 9,19 (2); - on 4,14,24,29,34,39,44,49 (8) → 2*5 + 8*1 = 18
   * O: + on 5,15,25,35,40,45,50 (7); - on 10,20,30 (3) → 7*5 + 3*1 = 38
   */
  it('all-5 answers yield known factor totals', () => {
    const answers = Object.fromEntries(ipipItems.map((i) => [i.id, 5]));
    const scores = scoreIpip50(answers);
    expect(scores).toEqual({ E: 30, A: 34, C: 34, ES: 18, O: 38 });
  });

  /**
   * Fixture: answer every item with raw Likert = 1 ("非常不准确").
   * +keyed → 1; -keyed → 5.
   * E: 5*1 + 5*5 = 30
   * A: 6*1 + 4*5 = 26
   * C: 6*1 + 4*5 = 26
   * ES: 2*1 + 8*5 = 42
   * O: 7*1 + 3*5 = 22
   */
  it('all-1 answers yield known factor totals', () => {
    const answers = Object.fromEntries(ipipItems.map((i) => [i.id, 1]));
    const scores = scoreIpip50(answers);
    expect(scores).toEqual({ E: 30, A: 26, C: 26, ES: 42, O: 22 });
  });

  it('mid answers (all 3) yield 30 on every factor', () => {
    const answers = Object.fromEntries(ipipItems.map((i) => [i.id, 3]));
    const scores = scoreIpip50(answers);
    expect(scores).toEqual({ E: 30, A: 30, C: 30, ES: 30, O: 30 });
  });
});

describe('keyword naming', () => {
  it('maps low ES + high A to 高敏感的温和派', () => {
    const { name } = buildKeyword({ E: 30, A: 40, C: 30, ES: 18, O: 30 });
    expect(name).toBe('高敏感的温和派');
  });
});
