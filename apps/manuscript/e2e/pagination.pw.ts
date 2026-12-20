import { expect, test } from '@playwright/test';

test('pagination preserves physical page breaks and dimensions on mobile', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /New document/i }).click();

  const editor = page.locator('.ProseMirror');
  const paragraphs = Array.from({ length: 80 }, (_, index) =>
    `Paragraph ${index + 1}. Pagination must calculate page boundaries from the configured paper dimensions, preserve the margins, and keep content flowing onto the next page without collapsing the document layout.`
  ).join('\n\n');

  await editor.fill(paragraphs);

  const pageBreaks = editor.locator('#pages > .rm-page-break');
  await expect.poll(() => pageBreaks.count(), { timeout: 20_000 }).toBeGreaterThan(1);

  const desktop = await editor.evaluate(element => ({
    width: element.getBoundingClientRect().width,
    pageCount: element.querySelectorAll('#pages > .rm-page-break').length,
    pageWidths: Array.from(element.querySelectorAll('#pages > .rm-page-break > .page'))
      .map(pageElement => pageElement.getBoundingClientRect().width),
  }));
  expect(desktop.width).toBeGreaterThan(700);
  expect(desktop.width).toBeLessThan(900);
  expect(desktop.pageCount).toBeGreaterThan(1);
  expect(desktop.pageWidths.every(width => width > 700 && width < 900)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });

  await expect.poll(() => editor.evaluate(element => element.getBoundingClientRect().width))
    .toBeCloseTo(desktop.width, 0);
  await expect.poll(() => pageBreaks.count()).toBe(desktop.pageCount);

  const mobileScroll = await page.locator('.page-scroll').evaluate(element => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
    overflowX: getComputedStyle(element).overflowX,
  }));
  expect(mobileScroll.scrollWidth).toBeGreaterThan(mobileScroll.clientWidth);
  expect(['auto', 'scroll']).toContain(mobileScroll.overflowX);

  const mobilePageWidths = await editor.locator('#pages > .rm-page-break > .page')
    .evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width));
  expect(mobilePageWidths).toHaveLength(desktop.pageWidths.length);
  expect(mobilePageWidths.every(width => Math.abs(width - desktop.width) < 1)).toBe(true);
});
