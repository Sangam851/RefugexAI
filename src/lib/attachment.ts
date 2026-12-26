export const ATTACH_OPEN = "\u27E6attachment:";
export const ATTACH_CLOSE = "\u27E7";
export const FILE_TEXT_MARKER = "\u27E6filetext\u27E7";
export const IMAGE_OPEN = "\u27E6image:";
export const IMAGE_CLOSE = "\u27E7";
/** Marks OCR text extracted from an attached image (never rendered in the UI). */
export const OCR_TEXT_MARKER = "\u27E6ocrtext\u27E7";
/** Marks JSON metadata (web-search sources + follow-ups) appended to an
 *  assistant message. Never rendered as text. */
export const SEARCH_META_MARKER = "\u27E6searchmeta\u27E7";

export interface SearchSource {
  title?: string;
  url: string;
}

export interface SearchMeta {
  sources: SearchSource[];
  followups: string[];
}

/** Appends search metadata to an assistant answer for persistence. */
export const appendSearchMeta = (content: string, meta?: SearchMeta | null): string => {
  if (!meta || (!meta.sources?.length && !meta.followups?.length)) return content;
  return `${content}\n${SEARCH_META_MARKER}${JSON.stringify(meta)}`;
};

/** Splits an assistant message into its visible answer and search metadata. */
export const parseSearchMeta = (
  content: string
): { text: string; meta: SearchMeta | null } => {
  const i = content.indexOf(SEARCH_META_MARKER);
  if (i === -1) return { text: content, meta: null };
  const text = content.slice(0, i).trimEnd();
  try {
    const parsed = JSON.parse(content.slice(i + SEARCH_META_MARKER.length)) as SearchMeta;
    return {
      text,
      meta: {
        sources: Array.isArray(parsed?.sources) ? parsed.sources.filter((s) => s?.url) : [],
        followups: Array.isArray(parsed?.followups) ? parsed.followups : [],
      },
    };
  } catch {
    return { text, meta: null };
  }
};

export interface ParsedMessage {
  fileName?: string;
  /** Data URL of an attached photo, if any. */
  imageUrl?: string;
  text: string;
}

/** Builds the outgoing message: chip marker + user text + extracted file text. */
export const buildMessageWithFile = (
  text: string,
  file?: { name: string; content: string }
): string => {
  if (!file) return text;
  return [
    `${ATTACH_OPEN}${file.name}${ATTACH_CLOSE}`,
    text,
    FILE_TEXT_MARKER,
    file.content,
  ].join("\n");
};

/** Prefixes a message with an inline image (data URL) marker. */
export const buildMessageWithImage = (text: string, imageUrl?: string): string =>
  imageUrl ? `${IMAGE_OPEN}${imageUrl}${IMAGE_CLOSE}\n${text}` : text;

/** Appends OCR text (hidden from the bubble, used only for the model prompt). */
export const appendOcrText = (text: string, ocr?: string): string =>
  ocr && ocr.trim() ? `${text}\n${OCR_TEXT_MARKER}\n${ocr.trim()}` : text;

/** Reads back the hidden OCR text from a stored message, if present. */
export const extractOcrText = (content: string): string => {
  const i = content.indexOf(OCR_TEXT_MARKER);
  return i === -1 ? "" : content.slice(i + OCR_TEXT_MARKER.length).trim();
};

/** Splits a stored message back into its chips + the text shown in the bubble. */
export const parseMessage = (content: string): ParsedMessage => {
  let rest = content;
  let imageUrl: string | undefined;
  let fileName: string | undefined;

  const ocrIdx = rest.indexOf(OCR_TEXT_MARKER);
  if (ocrIdx !== -1) rest = rest.slice(0, ocrIdx);

  if (rest.startsWith(IMAGE_OPEN)) {
    const close = rest.indexOf(IMAGE_CLOSE, IMAGE_OPEN.length);
    if (close !== -1) {
      imageUrl = rest.slice(IMAGE_OPEN.length, close);
      rest = rest.slice(close + IMAGE_CLOSE.length).replace(/^\n/, "");
    }
  }

  if (rest.startsWith(ATTACH_OPEN)) {
    const close = rest.indexOf(ATTACH_CLOSE, ATTACH_OPEN.length);
    if (close !== -1) {
      fileName = rest.slice(ATTACH_OPEN.length, close);
      rest = rest.slice(close + ATTACH_CLOSE.length).replace(/^\n/, "");
      const marker = rest.indexOf(FILE_TEXT_MARKER);
      if (marker !== -1) rest = rest.slice(0, marker);
    }
  }

  return { fileName, imageUrl, text: rest.trim() };
};

/** Human-readable thread title for any message — never leaks base64 or markers. */
export const titleFromMessage = (content: string): string => {
  const { text, fileName, imageUrl } = parseMessage(content);
  const base = text.split('\n\n[Command workspace context')[0] || fileName || (imageUrl ? "Image" : "New chat");
  return base.slice(0, 60);
};

/** Message text with the image blob stripped — safe to send as model history. */
export const stripImage = (content: string): string => {
  if (!content.startsWith(IMAGE_OPEN)) return content;
  const close = content.indexOf(IMAGE_CLOSE, IMAGE_OPEN.length);
  if (close === -1) return content;
  const rest = content.slice(close + IMAGE_CLOSE.length).replace(/^\n/, "");
  return rest.trim() ? `[image attached]\n${rest}` : "[image attached]";
};
