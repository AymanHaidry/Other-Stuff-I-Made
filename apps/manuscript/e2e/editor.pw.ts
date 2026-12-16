import { expect, test } from '@playwright/test';

test('primary editor flow, dialogs and local autosave survive reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /New document/i }).click();

  const title = page.getByRole('textbox', { name: 'Document title' });
  await title.fill('Browser regression draft');
  const editor = page.locator('.ProseMirror');
  await expect(editor).toBeVisible();
  await editor.click();
  await editor.fill('Autosave survives a browser reload.');

  // Table insertion dialog must mount inside the editor screen and insert a real table.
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
  await pageDesignDialog.getByRole('button', { name: 'Done' }).click();

  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 5_000 });
  await page.reload();

  // App returns to the library; the saved document must still be present and reopenable.
  const savedDocument = page.getByRole('button', { name: /Browser regression draft/ });
  await expect(savedDocument).toBeVisible({ timeout: 10_000 });
  await savedDocument.click();
  await expect(page.locator('.ProseMirror')).toContainText('Autosave survives a browser reload.');
  await expect(page.locator('.ProseMirror table')).toHaveCount(1);
  await expect(page.locator('.ProseMirror img')).toHaveCount(1);
});
