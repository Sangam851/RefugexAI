export const ATTACH_OPEN = "\u27E6attachment:";
export const ATTACH_CLOSE = "\u27E7";
export const FILE_TEXT_MARKER = "\u27E6filetext\u27E7";

export interface ParsedMessage {
  fileName?: string;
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

/** Splits a stored message back into a chip filename + the text shown in the bubble. */
export const parseMessage = (content: string): ParsedMessage => {
  if (!content.startsWith(ATTACH_OPEN)) return { text: content };
  const close = content.indexOf(ATTACH_CLOSE);
  if (close === -1) return { text: content };
  const fileName = content.slice(ATTACH_OPEN.length, close);
  let rest = content.slice(close + ATTACH_CLOSE.length).replace(/^\n/, "");
  const marker = rest.indexOf(FILE_TEXT_MARKER);
  if (marker !== -1) rest = rest.slice(0, marker);
  return { fileName, text: rest.trim() };
};
