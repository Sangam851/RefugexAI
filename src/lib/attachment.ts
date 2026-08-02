export const ATTACH_OPEN = "\u27E6attachment:";
export const ATTACH_CLOSE = "\u27E7";
export const FILE_TEXT_MARKER = "\u27E6filetext\u27E7";
export const IMAGE_OPEN = "\u27E6image:";
export const IMAGE_CLOSE = "\u27E7";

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

/** Splits a stored message back into its chips + the text shown in the bubble. */
export const parseMessage = (content: string): ParsedMessage => {
  let rest = content;
  let imageUrl: string | undefined;
  let fileName: string | undefined;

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

/** Message text with the image blob stripped — safe to send as model history. */
export const stripImage = (content: string): string => {
  if (!content.startsWith(IMAGE_OPEN)) return content;
  const close = content.indexOf(IMAGE_CLOSE, IMAGE_OPEN.length);
  if (close === -1) return content;
  const rest = content.slice(close + IMAGE_CLOSE.length).replace(/^\n/, "");
  return rest.trim() ? `[image attached]\n${rest}` : "[image attached]";
};
