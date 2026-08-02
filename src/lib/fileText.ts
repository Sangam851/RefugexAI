export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_EXTRACTED_CHARS = 20000;

export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".pdf", ".docx"] as const;

export class FileExtractionError extends Error {}

const extensionOf = (name: string) => {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
};

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const pages: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim()
    );
    if (pages.join("\n").length > MAX_EXTRACTED_CHARS) break;
  }
  await (doc as unknown as { destroy?: () => Promise<void> }).destroy?.();
  return pages.filter(Boolean).join("\n\n");
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth/mammoth.browser.js");
  const buffer = await file.arrayBuffer();
  const result = await (mammoth as any).extractRawText({ arrayBuffer: buffer });
  return String(result?.value ?? "").trim();
}

/** Extracts plain text from a .txt/.md/.pdf/.docx file entirely in the browser. */
export async function extractTextFromFile(file: File): Promise<string> {
  const ext = extensionOf(file.name);

  if (!SUPPORTED_EXTENSIONS.includes(ext as (typeof SUPPORTED_EXTENSIONS)[number])) {
    throw new FileExtractionError(
      `"${ext || file.name}" isn't supported. Please upload a .txt, .pdf or .docx file.`
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new FileExtractionError(
      `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. Please upload a file under 10 MB.`
    );
  }

  let text = "";
  try {
    if (ext === ".pdf") text = await extractPdf(file);
    else if (ext === ".docx") text = await extractDocx(file);
    else text = (await file.text()).trim();
  } catch (err) {
    if (err instanceof FileExtractionError) throw err;
    throw new FileExtractionError(
      "We couldn't read that file. It may be corrupted, password-protected or scanned."
    );
  }

  if (!text.trim()) {
    throw new FileExtractionError(
      "No readable text found in that file — scanned images aren't supported yet."
    );
  }

  return text.length > MAX_EXTRACTED_CHARS
    ? `${text.slice(0, MAX_EXTRACTED_CHARS)}\n\n[Truncated — only the first part of this document was included.]`
    : text;
}
