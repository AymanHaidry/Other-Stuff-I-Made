import { Document, Packer } from 'docx';
import { htmlToContent } from 'docx/html';

/**
 * Convert the editor's supported HTML into a browser-generated DOCX Blob.
 * Kept behind a dynamic import at the call site so document export is not
 * downloaded until the user requests it.
 */
export async function createDocxBlob(html: string): Promise<Blob> {
  const children = htmlToContent(html);
  const document = new Document({
    sections: [{ children }],
  });
  return Packer.toBlob(document);
}
