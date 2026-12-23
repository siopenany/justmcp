/** Plain X intent URL. No script SDK. */
export function shareOnXUrl(name: string, pageUrl: string): string {
  const text = `My MCP ${name} is listed on JustMCP ${pageUrl}`;
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

export function shareOnXLabel(zh: boolean): string {
  return zh ? "分享到 X" : "Share on X";
}
