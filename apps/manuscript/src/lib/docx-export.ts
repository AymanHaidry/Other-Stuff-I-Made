/**
 * Convert editor HTML into a browser-generated DOCX Blob.
 * The exporter is loaded only when the user requests a DOCX download.
 */
export async function createDocxBlob(html: string): Promise<Blob> {
  const [{ Document, Packer }, { htmlToContent }] = await Promise.all([
    import('docx'),
    import('docx/html'),
  ]);
  const children = htmlToContent(html);
  const document = new Document({
    sections: [{ children }],
  });
  return Packer.toBlob(document);
}
