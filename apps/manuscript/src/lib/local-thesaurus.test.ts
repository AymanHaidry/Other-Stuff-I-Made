import { describe, expect, it } from 'vitest';
import { LOCAL_THESAURUS } from './local-thesaurus';

describe('offline thesaurus', () => {
  it('provides local suggestions without a network dependency', () => {
    expect(LOCAL_THESAURUS.good).toContain('excellent');
    expect(LOCAL_THESAURUS.important).toContain('essential');
  });
  it('returns no result for terms outside its curated starter vocabulary', () => {
    expect(LOCAL_THESAURUS['not-in-starter-list']).toBeUndefined();
  });
});
