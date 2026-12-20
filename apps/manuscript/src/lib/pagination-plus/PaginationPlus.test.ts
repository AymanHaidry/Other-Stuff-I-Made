import { describe, expect, it } from 'vitest';
import { getStablePageCount } from './PaginationPlus';

describe('PaginationPlus stable page counting', () => {
  const pageContentHeight = 979;

  it('counts from measured document content height', () => {
    expect(getStablePageCount(0, pageContentHeight)).toBe(1);
    expect(getStablePageCount(pageContentHeight - 1, pageContentHeight)).toBe(1);
    expect(getStablePageCount(pageContentHeight, pageContentHeight)).toBe(1);
    expect(getStablePageCount(pageContentHeight + 1, pageContentHeight)).toBe(2);
    expect(getStablePageCount(pageContentHeight * 5 + 1, pageContentHeight)).toBe(6);
  });

  it('keeps runaway measurements bounded', () => {
    expect(getStablePageCount(pageContentHeight * 100, pageContentHeight)).toBe(50);
  });

  it('treats empty or invalid measurements as one page', () => {
    expect(getStablePageCount(-10, pageContentHeight)).toBe(1);
    expect(getStablePageCount(Number.NaN, pageContentHeight)).toBe(1);
    expect(getStablePageCount(10, Number.NaN)).toBe(1);
  });
});
