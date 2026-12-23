/**
 * Parse tools and use cases from README or listing text already on disk.
 * Does not fetch the network. Call this at import or build time.
 */

const TOOL_HEADING = /^(tools?|available tools|mcp tools|工具)\b/i;
const USE_HEADING = /^(use cases?|examples?|what you can do|features?|when to use|使用场景|功能)\b/i;
const TOOL_LINE =
  /^\s*(?:[-*+]|\d+[.)])\s+(?:`([^`]+)`|\*\*([^*]+)\*\*|([A-Za-z][A-Za-z0-9_.:-]{1,79}))\s*[:.\-–—]\s+(.+)$/;
const BULLET = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/;

function clean(text) {
  return String(text || "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[`*_>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function headingText(line) {
  const match = String(line || "").match(/^#{1,6}\s+(.+)$/);
  return match ? clean(match[1]) : "";
}

/**
 * @param {string} markdown
 * @returns {{ tools: { name: string, description: string }[], useCases: string[] }}
 */
export function extractReadmeFacts(markdown) {
  const tools = [];
  const useCases = [];
  const seenTools = new Set();
  const seenCases = new Set();
  let section = "";

  const addTool = (name, description) => {
    const id = String(name || "").trim();
    const text = clean(description).slice(0, 200);
    if (!id || id.length > 80 || !text || seenTools.has(id.toLowerCase())) return;
    seenTools.add(id.toLowerCase());
    tools.push({ name: id, description: text });
  };

  const addCase = (text) => {
    const value = clean(text).slice(0, 160);
    if (value.length < 8 || seenCases.has(value.toLowerCase())) return;
    seenCases.add(value.toLowerCase());
    useCases.push(value);
  };

  for (const raw of String(markdown || "").split("\n")) {
    const heading = headingText(raw);
    if (heading) {
      if (TOOL_HEADING.test(heading)) section = "tools";
      else if (USE_HEADING.test(heading)) section = "uses";
      else section = "";
      continue;
    }
    if (raw.trim().startsWith("```")) continue;
    const tool = raw.match(TOOL_LINE);
    if (tool && (section === "tools" || section === "")) {
      addTool(tool[1] || tool[2] || tool[3], tool[4]);
      continue;
    }
    const bullet = raw.match(BULLET);
    if (!bullet) continue;
    if (section === "tools") {
      const named = bullet[1].match(/^(?:`([^`]+)`|\*\*([^*]+)\*\*|([A-Za-z][A-Za-z0-9_.:-]{1,79}))\s*[:.\-–—]?\s*(.*)$/);
      if (named) addTool(named[1] || named[2] || named[3], named[4] || named[1] || named[2] || named[3]);
      continue;
    }
    if (section === "uses") addCase(bullet[1]);
  }

  return { tools: tools.slice(0, 40), useCases: useCases.slice(0, 8) };
}

/** Short listing fields already stored in the repo. */
export function extractListingFacts(listing) {
  const chunks = [
    listing?.readme_excerpt,
    listing?.description_en,
    listing?.description_zh,
    ...(listing?.limits_en || []),
  ].filter(Boolean);
  const fromText = extractReadmeFacts(chunks.join("\n"));
  const tools = [...(listing?.tools || []).filter((tool) => tool?.name)];
  const seen = new Set(tools.map((tool) => String(tool.name).toLowerCase()));
  for (const tool of fromText.tools) {
    if (seen.has(tool.name.toLowerCase())) continue;
    tools.push(tool);
    seen.add(tool.name.toLowerCase());
  }
  return { tools: tools.slice(0, 40), useCases: fromText.useCases };
}
