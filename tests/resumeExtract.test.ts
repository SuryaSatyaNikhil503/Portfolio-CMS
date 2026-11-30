import { describe, it, expect } from "vitest";
import { readPdfText, PdfError, MAX_PDF_BYTES } from "@/lib/resume/extract";

describe("readPdfText", () => {
  it("rejects files that are not PDFs", async () => {
    await expect(readPdfText(new TextEncoder().encode("<html>not a pdf</html>"))).rejects.toBeInstanceOf(PdfError);
  });
  it("rejects files over 5 MB before reading them", async () => {
    const big = new Uint8Array(MAX_PDF_BYTES + 1); big.set(new TextEncoder().encode("%PDF-1.7"));
    await expect(readPdfText(big)).rejects.toThrow(/5 MB/);
  });
  it("rejects a corrupt PDF with a friendly error", async () => {
    await expect(readPdfText(new TextEncoder().encode("%PDF-1.7 garbage"))).rejects.toBeInstanceOf(PdfError);
  });
});
