import { PAGE_SIZES } from 'tiptap-pagination-plus';

export const MANUSCRIPT_PAGINATION = {
  pageWidth: PAGE_SIZES.A4.width,
  pageHeight: PAGE_SIZES.A4.height,
  pageGap: 28,
  pageGapBorderSize: 1,
  pageGapBorderColor: '#dedee1',
  pageBreakBackground: '#f0f0f2',
  marginTop: 72,
  marginBottom: 72,
  marginLeft: 72,
  marginRight: 72,
  contentMarginTop: 0,
  contentMarginBottom: 0,
  footerRight: 'Page {page}',
} as const;
