const CONTENT_WIDTH = 1056;

export const OG_FOOTER = "justmcp.openany.si · OpenAny, The B2A Gateway";

export function contentWidth(): number {
  return CONTENT_WIDTH;
}

export function sanitizeCardText(value: string): string {
  return value
    .replace(/\bmarketplaces\b/gi, "catalogs")
    .replace(/\bmarketplace\b/gi, "catalog")
    .replace(/\s+/g, " ")
    .trim();
}

function charWidth(char: string, fontSize: number): number {
  const code = char.codePointAt(0) ?? 0;
  if (code >= 0x2e80) return fontSize;
  if (char === " ") return fontSize * 0.33;
  if ("ilIjtfr1|.,'`".includes(char)) return fontSize * 0.32;
  if ("mwMW@#%&".includes(char)) return fontSize * 0.85;
  return fontSize * 0.56;
}

export function measureText(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) width += charWidth(char, fontSize);
  return width;
}

function canBreakAfter(char: string): boolean {
  return char === " " || char === "/" || char === "-" || (char.codePointAt(0) ?? 0) >= 0x2e80;
}

/** Fit text onto a fixed number of lines. The last line ends with an ellipsis when text remains. */
export function wrapLines(value: string, fontSize: number, maxWidth: number, maxLines: number): string[] {
  const text = sanitizeCardText(value);
  if (!text || maxLines < 1) return [];
  const ellipsis = "…";
  const lines: string[] = [];
  let index = 0;
  while (index < text.length && lines.length < maxLines) {
    let end = index;
    let breakAt = -1;
    while (end < text.length && measureText(text.slice(index, end + 1), fontSize) <= maxWidth) {
      if (canBreakAfter(text[end] ?? "")) breakAt = end + 1;
      end += 1;
    }
    const more = end < text.length;
    if (more && breakAt > index && text[end] !== " ") end = breakAt;
    if (end === index) end = Math.min(index + 1, text.length);
    let piece = text.slice(index, end).trim();
    index = end;
    while (text[index] === " ") index += 1;
    const lastLine = lines.length === maxLines - 1;
    if (lastLine && index < text.length) {
      while (piece.length > 0 && measureText(`${piece}${ellipsis}`, fontSize) > maxWidth) {
        piece = piece.slice(0, -1).trimEnd();
      }
      piece = `${piece}${ellipsis}`;
      if (piece !== ellipsis) lines.push(piece);
      break;
    }
    if (piece) lines.push(piece);
  }
  return lines;
}
