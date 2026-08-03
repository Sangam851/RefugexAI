// Client-side OCR with Tesseract.js. Loaded lazily so the ~big wasm/worker
// assets only download when a user actually attaches a photo.

export const OCR_LANGS = "eng+nep";

/**
 * Extracts text from an image data URL using English + Nepali (Devanagari)
 * language data. Never throws — OCR is best-effort context for the model.
 */
export const ocrImage = async (dataUrl: string): Promise<string> => {
  try {
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker(OCR_LANGS);
    try {
      const { data } = await worker.recognize(dataUrl);
      const text = (data?.text ?? "").replace(/\n{3,}/g, "\n\n").trim();
      return text.length > 6000 ? `${text.slice(0, 6000)}…` : text;
    } finally {
      await worker.terminate();
    }
  } catch (err) {
    console.error("OCR failed", err);
    return "";
  }
};