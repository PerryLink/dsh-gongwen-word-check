import { describe, it, expect } from 'vitest';
import { runGongwenWordCheckV2 } from '../src/v2-compliance-v2.js';

describe('dsh-gongwen-word-check v2 compliance', () => {
  it('blocks mixed 请示报告 wording and enforces offlineOnly', () => {
    const res = runGongwenWordCheckV2(
      { docId: 'GWW-1', text: '关于项目预算的请示报告', fields: {} },
      undefined,
      { asOfDate: '2026-06-01' },
    );
    expect(res.offlineOnlyEnforced).toBe(true);
    expect(res.passedDeterministicGate).toBe(false);
  });
});
