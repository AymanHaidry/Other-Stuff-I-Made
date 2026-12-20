import { expect, test } from '@playwright/test';

test('primary editor flow, dialogs and local autosave survive reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /New document/i }).click();

  const title = page.getByRole('textbox', { name: 'Document title' });
  await title.fill('Browser regression draft');
  const editor = page.locator('.ProseMirror');
  await expect(editor).toBeVisible();
  // The newly mounted editor must settle on one real page before accepting input.
  const initialPages = editor.locator('#pages > .rm-page-break');
  await expect.poll(() => initialPages.count(), { timeout: 10_000 }).toBeLessThanOrEqual(3);
  const initialPageCount = await initialPages.count();
  await page.waitForTimeout(1_200);
  await expect(initialPages).toHaveCount(initialPageCount);
  await editor.click();
  await editor.fill('Autosave survives a browser reload.');

  // The complete toolbar is always visible; no ribbon tab switch is required.
  await expect(page.locator('.ribbon-tabs')).toHaveCount(0);
  await expect(page.getByTitle('Insert table')).toBeVisible();
  await page.getByTitle('Insert table').click();
  const tableDialog = page.getByRole('dialog', { name: 'Table settings' });
  await expect(tableDialog).toBeVisible();
  await tableDialog.getByRole('button', { name: /Insert table/i }).click();
  await expect(editor.locator('table')).toHaveCount(1);
  await editor.locator('th, td').first().click();
  await page.getByTitle('Table settings').click();
  const tableSettings = page.getByRole('dialog', { name: 'Table settings' });
  await expect(tableSettings).toBeVisible();
  await tableSettings.getByRole('button', { name: 'Apply settings' }).click();
  await expect(tableSettings).toHaveCount(0);

  // Image dialog is exercised through a real file selection, not by rendering a stub.
  await page.getByTitle('Insert image').click();
  const imageInput = page.locator('input[type="file"][accept^="image/"]');
  await imageInput.setInputFiles({
    name: 'pixel.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64'),
  });
  const imageDialog = page.getByRole('dialog', { name: 'Image settings' });
  await expect(imageDialog).toBeVisible();
  await imageDialog.getByRole('button', { name: 'Apply' }).click();
  await expect(editor.locator('img')).toHaveCount(1);

  // Watermark and page-design dialogs must open and close without trapping the editor.
  await page.getByRole('button', { name: 'Watermark' }).click();
  const watermarkDialog = page.getByRole('dialog', { name: 'Watermark' });
  await expect(watermarkDialog).toBeVisible();
  await watermarkDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(watermarkDialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Page design' }).click();
  const pageDesignDialog = page.getByRole('dialog', { name: 'Page colour' });
  await expect(pageDesignDialog).toBeVisible();
  await pageDesignDialog.getByRole('button', { name: 'Pale blue' }).click();
  await pageDesignDialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.paper')).toHaveCSS('background-color', 'rgb(238, 244, 251)');

  // Page setup changes the actual pagination configuration and persists per document.
  await page.getByRole('button', { name: 'Page setup' }).click();
  const pageSetupDialog = page.getByRole('dialog', { name: 'Page setup' });
  await expect(pageSetupDialog).toBeVisible();
  await pageSetupDialog.getByLabel('Paper size').selectOption('Letter');
  await pageSetupDialog.getByLabel('Orientation').selectOption('Landscape');
  await pageSetupDialog.getByLabel('Top').fill('20');
  await pageSetupDialog.getByLabel('Show page border').check();
  await pageSetupDialog.getByLabel('Border colour').evaluate(element => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, '#aabbcc');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await pageSetupDialog.getByLabel('Header text').fill('North header');
  await pageSetupDialog.getByLabel('Footer text').fill('North footer');
  await pageSetupDialog.getByLabel('Header / footer colour').evaluate(element => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, '#334455');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(pageSetupDialog.getByLabel('Header / footer colour')).toHaveValue('#334455');
  await pageSetupDialog.getByLabel('Page number position').selectOption('header-center');
  await pageSetupDialog.getByLabel('Page number format').selectOption('total');
  await pageSetupDialog.getByLabel('Show page number on first page').uncheck();
  await pageSetupDialog.getByLabel('Alternate page-number sides on facing pages').check();
  await pageSetupDialog.getByRole('button', { name: 'Apply layout' }).click();
  await expect(page.locator('footer.statusbar')).toContainText('Letter · Landscape');
  await expect(page.locator('.page-scroll')).toHaveCSS('--page-width', '1056px');
  const paginatedEditor = page.locator('.rm-with-pagination');
  await expect(paginatedEditor).toHaveCSS('--rm-page-width', '1056px');
  await expect(paginatedEditor).toHaveCSS('--rm-page-height', '816px');
  await expect(page.locator('.rm-page-header').first()).toHaveCSS('color', 'rgb(51, 68, 85)');
  await expect(page.locator('.rm-page-header').first()).toContainText('North header');
  await expect(page.locator('.rm-page-footer').first()).toContainText('North footer');
  await expect(page.locator('#pages > .rm-page-break > .page').first()).toHaveCSS('border-top-color', 'rgb(170, 187, 204)');

  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 5_000 });
  await page.reload();

  // App returns to the library; the saved document must still be present and reopenable.
  const savedDocument = page.locator('.library-doc').filter({ hasText: 'Browser regression draft' });
  await expect(savedDocument).toBeVisible({ timeout: 10_000 });
  await savedDocument.click();
  const reopenedEditor = page.locator('.ProseMirror');
  await expect(reopenedEditor).toContainText('Autosave survives a browser reload.');
  await expect(reopenedEditor.locator('table')).toHaveCount(1);
  await expect(reopenedEditor.locator('img')).toHaveCount(1);
  await expect(page.locator('.paper')).toHaveCSS('background-color', 'rgb(238, 244, 251)');
  await expect(page.locator('footer.statusbar')).toContainText('Letter · Landscape');
  // Opening a saved document must settle at its real page count, not keep appending pages.
  const reopenedPages = reopenedEditor.locator('#pages > .rm-page-break');
  await expect.poll(() => reopenedPages.count(), { timeout: 10_000 }).toBeLessThanOrEqual(3);
  const pageCountAfterOpen = await reopenedPages.count();
  await page.waitForTimeout(1_200);
  await expect(reopenedPages).toHaveCount(pageCountAfterOpen);
  await page.getByRole('button', { name: 'Page setup' }).click();
  const persistedLayout = page.getByRole('dialog', { name: 'Page setup' });
  await expect(persistedLayout.getByLabel('Page number position')).toHaveValue('header-center');
  await expect(persistedLayout.getByLabel('Page number format')).toHaveValue('total');
  await expect(persistedLayout.getByLabel('Show page number on first page')).not.toBeChecked();
  await expect(persistedLayout.getByLabel('Alternate page-number sides on facing pages')).toBeChecked();
  await persistedLayout.getByRole('button', { name: 'Close' }).click();

  // The full formatting toolbar is visible without switching tabs.
  await expect(page.locator('.ribbon-tabs')).toHaveCount(0);
  await expect(page.getByTitle('Bold')).toBeVisible();
  await expect(page.getByTitle('Insert table')).toBeVisible();
  await expect(page.getByTitle('Align left')).toBeVisible();
  expect(await page.locator('.page-scroll').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);

  // Core editor regressions: word count, replace, undo and redo.
  await expect(page.locator('footer.statusbar')).toContainText(/\d+ words/);
  await page.getByRole('button', { name: 'Find' }).click();
  const findDialog = page.getByRole('dialog', { name: 'Find and replace' });
  await expect(findDialog).toBeVisible();
  await findDialog.getByPlaceholder('Search in this document').fill('Autosave');
  await findDialog.getByPlaceholder('Replacement text').fill('Recovered');
  await findDialog.getByRole('button', { name: 'Replace all' }).click();
  await findDialog.getByRole('button', { name: 'Close' }).last().click();
  await expect(reopenedEditor).toContainText('Recovered');
  await expect(reopenedEditor).toHaveAttribute('spellcheck', 'true');
  await page.getByTitle('Spellcheck on').click();
  await expect(reopenedEditor).toHaveAttribute('spellcheck', 'false');
  await page.getByTitle('Spellcheck off').click();
  await expect(reopenedEditor).toHaveAttribute('spellcheck', 'true');
  await reopenedEditor.click();
  await reopenedEditor.press('Control+z');
  await expect(reopenedEditor).toContainText('Autosave');
  await reopenedEditor.press('Control+Shift+z');
  await expect(reopenedEditor).toContainText('Recovered');
  await reopenedEditor.evaluate(root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const index = node.textContent?.indexOf('Recovered') ?? -1;
      if (index >= 0) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 'Recovered'.length);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        break;
      }
    }
  });
  await page.getByTitle('Thesaurus').click();
  const thesaurus = page.getByRole('dialog', { name: 'Thesaurus' });
  await expect(thesaurus).toBeVisible();
  await thesaurus.getByRole('button', { name: 'restored' }).click();
  await expect(reopenedEditor).toContainText('restored');

  // Print must use the saved paper dimensions and margins rather than hard-coded A4.
  await page.evaluate(() => { window.print = () => {}; });
  await page.getByTitle('Print / PDF').click();
  const printLayout = page.locator('style[data-manuscript-print-layout]');
  const printCss = await printLayout.evaluate(element => element.textContent ?? '');
  expect(printCss).toContain('size: 279.4mm 215.9mm');
  expect(printCss).toContain('margin: 0;');
  expect(printCss).toContain('height:215.9mm');
  expect(printCss).toContain('color:#334455');

  // Export must produce a real downloadable file.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'TXT', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename().toLowerCase().endsWith('.txt')).toBe(true);

  // Import creates a new local document and restores the editor view.
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  const importInput = page.locator('input[type="file"][accept=".docx,.html,.htm,.txt"]');
  await importInput.setInputFiles({
    name: 'Imported note.html',
    mimeType: 'text/html',
    buffer: Buffer.from('<p>Imported document content.</p>'),
  });
  await expect(page.getByRole('textbox', { name: 'Document title' })).toHaveValue('Imported note');
  await expect(page.locator('.ProseMirror')).toContainText('Imported document content.');
  await expect(page.locator('.page-scroll .paper')).toBeVisible();
  await expect(page.locator('footer.statusbar')).toContainText('A4');

  // Explicitly verify the editor's Documents control returns to the library.
  await page.getByRole('button', { name: 'Documents' }).click();
  await expect(page.getByRole('heading', { name: 'Good writing starts here.' })).toBeVisible();
  // Theme changes in the library must not leave the previously active document guard stuck.
  await page.getByRole('button', { name: 'Toggle appearance' }).click();
  await page.getByRole('button', { name: /Imported note/ }).click();
  await expect(page.getByRole('textbox', { name: 'Document title' })).toHaveValue('Imported note');
});


test('section and column layout controls insert document structure', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /New document/i }).click();
  const editor = page.locator('.ProseMirror');
  await editor.fill('A paragraph that can be laid out in columns.');
  await editor.click();
  await page.getByTitle('Wrap selection in two columns').click();
  await expect(editor.locator('.manuscript-columns')).toHaveCount(1);
  await page.getByTitle('Insert section break').click();
  await expect(editor.locator('.manuscript-section-break')).toHaveCount(1);
  await page.getByTitle('Insert column break').click();
  await expect(editor.locator('.manuscript-column-break')).toHaveCount(1);
});

test('multiple document tabs and mobile layout remain usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /New document/i }).click();
  const title = page.getByRole('textbox', { name: 'Document title' });
  const editor = page.locator('.ProseMirror');
  await title.fill('First note');
  await editor.fill('First document content.');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 5_000 });

  await page.locator('.document-tab-new').click();
  await title.fill('Second note');
  await editor.fill('Second document content.');
  await expect(page.locator('.document-tab')).toHaveCount(2);
  await page.locator('.document-tab-select').filter({ hasText: 'First note' }).click();
  await expect(title).toHaveValue('First note');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.toolbar')).toBeVisible();
  await expect(page.getByTitle('Insert table')).toBeVisible();
  const horizontalOverflow = await page.locator('.page-scroll').evaluate(element => element.scrollWidth - element.clientWidth);
  expect(horizontalOverflow).toBeLessThanOrEqual(1);

  await page.locator('.document-tab-new').click();
  await title.fill('Third note');
  await editor.fill('Pending edits should be confirmed before closing.');
  await page.locator('.document-tab.active .document-tab-close').click();
  const closeDialog = page.getByRole('dialog', { name: 'Save changes before closing?' });
  await expect(closeDialog).toBeVisible();
  await closeDialog.getByRole('button', { name: 'Save and close' }).click();
  await expect(title).toHaveValue('First note');

  await page.getByRole('button', { name: 'Documents' }).click();
  const secondCard = page.locator('.library-doc-wrap').filter({ hasText: 'Second note' });
  await secondCard.locator('.library-doc-delete').click();
  const deleteDialog = page.getByRole('dialog', { name: 'Delete this document?' });
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByRole('button', { name: 'Delete permanently' }).click();
  await expect(page.locator('.library-doc-wrap').filter({ hasText: 'Second note' })).toHaveCount(0);
});
