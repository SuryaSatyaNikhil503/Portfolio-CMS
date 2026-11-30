import { extractText, getDocumentProxy } from "unpdf";

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

/** An error whose message is safe to show the admin. */
export class PdfError extends Error {}

/** Checks the bytes really are a PDF of at most 5 MB, then returns its text (pages joined). */
export async function readPdfText(buf: Uint8Array): Promise<string> {
  if (buf.byteLength > MAX_PDF_BYTES) throw new PdfError("The PDF is larger than 5 MB.");
  if (new TextDecoder().decode(buf.subarray(0, 5)) !== "%PDF-") throw new PdfError("That file is not a PDF.");
  try {
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  } catch {
    throw new PdfError("Could not read text from this PDF. Is it a scanned image?");
  }
}
