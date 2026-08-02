export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB before compression
const MAX_DIMENSION = 1024;
const JPEG_QUALITY = 0.82;

export class ImageError extends Error {}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ImageError("We couldn't open that image."));
    img.src = src;
  });

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ImageError("We couldn't read that image."));
    reader.readAsDataURL(file);
  });

/**
 * Reads a photo and downscales it to a compact JPEG data URL so it can be
 * previewed, stored with the message, and sent to the vision model.
 */
export async function fileToCompressedDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new ImageError("That file isn't an image. Please choose a photo.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ImageError("That photo is too large. Please choose one under 15 MB.");
  }

  const original = await readAsDataUrl(file);
  const img = await loadImage(original);

  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return original;
  ctx.drawImage(img, 0, 0, width, height);

  try {
    return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  } catch {
    return original;
  }
}
