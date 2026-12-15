import { describe, expect, it } from 'vitest';
import { MANUSCRIPT_PAGINATION } from './pagination';

describe('Manuscript page layout', () => {
  it('uses A4 dimensions', () => {
    expect(MANUSCRIPT_PAGINATION.pageWidth).toBe(794);
    expect(MANUSCRIPT_PAGINATION.pageHeight).toBe(1123);
  });

  it('reserves consistent printable margins and page numbering', () => {
    expect(MANUSCRIPT_PAGINATION.marginTop).toBe(72);
    expect(MANUSCRIPT_PAGINATION.marginBottom).toBe(72);
    expect(MANUSCRIPT_PAGINATION.marginLeft).toBe(72);
    expect(MANUSCRIPT_PAGINATION.marginRight).toBe(72);
    expect(MANUSCRIPT_PAGINATION.footerRight).toBe('Page {page}');
  });
});
