import { describe, expect, it } from 'vitest';
import { MANUSCRIPT_PAGINATION as page } from './pagination';

describe('Pagination contract', () => {
  it('defines usable page dimensions and positive printable space', () => {
    expect(page.pageWidth).toBeGreaterThan(0);
    expect(page.pageHeight).toBeGreaterThan(0);
    expect(page.pageWidth - page.marginLeft - page.marginRight).toBeGreaterThan(0);
    expect(page.pageHeight - page.marginTop - page.marginBottom).toBeGreaterThan(0);
  });

  it('keeps page spacing and margins valid across page sizes', () => {
    expect(page.pageGap).toBeGreaterThanOrEqual(0);
    expect(page.pageGapBorderSize).toBeGreaterThanOrEqual(0);
    for (const margin of [page.marginTop, page.marginBottom, page.marginLeft, page.marginRight]) {
      expect(margin).toBeGreaterThanOrEqual(0);
    }
  });

  it('uses a page-number token rather than a hard-coded page label', () => {
    expect(page.footerRight).toMatch(/\{page\}/);
  });
});
