/**
 * Compact catalog bundled into the Worker for the read-only /mcp tools.
 * One record per public server and skill. Search responses are sliced from this.
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./rules.mjs";
import { loadVerifications, verificationSummary } from "./verify.mjs";

const SITE = "https://justmcp.openany.si";

function clip(value, max = 180) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trim()}…`;
}

function installSnippet(data) {
  const install = data.install || {};
  if (install.command) return [install.command, ...(install.args || [])].join(" ");
  if (install.npm) return `npx -y ${install.npm}`;
  if (install.pypi) return `uvx ${install.pypi}`;
  if (install.docker) return `docker run -i --rm ${install.docker}`;
  if (install.url) return install.url;
  return "";
}

function serverRecord(owner, slug, data, verifications) {
  if (data.status === "deprecated" || data.thin === true) return null;
  const env = Array.isArray(data.install?.env) ? data.install.env : [];
  return {
    id: `${owner}/${slug}`,
    name: data.name || slug,
    name_zh: data.name_zh || "",
    summary: clip(data.summary_en, 200),
    summary_zh: clip(data.summary_zh || "", 200),
    categories: data.categories || [],
    tasks: data.tasks || [],
    transport: data.transport || "",
    auth: env.some((item) => item.secret) ? "secret" : "none",
    url: `${SITE}/servers/${owner}/${slug}/`,
    install_snippet: installSnippet(data),
    added: String(data.added || "").slice(0, 10),
    tools: (data.tools || []).slice(0, 24).map((tool) => ({
      name: tool.name,
      description: clip(tool.description, 160),
    })),
    limits: (data.limits_en || []).slice(0, 4).map((line) => clip(line, 160)),
    install: {
      npm: data.install?.npm || "",
      pypi: data.install?.pypi || "",
      docker: data.install?.docker || "",
      url: data.install?.url || "",
      command: data.install?.command || "",
      args: data.install?.args || [],
      env: env.map((item) => ({ name: item.name, secret: Boolean(item.secret) })),
    },
    verification: verificationSummary(verifications[`${owner}/${slug}`]),
  };
}

export function buildMcpCatalog() {
  const servers = [];
  const seen = new Set();
  const verifications = loadVerifications(path.join(ROOT, "data/verifications.json"));
  const root = path.join(ROOT, "servers");
  for (const owner of fs.readdirSync(root).sort()) {
    const dir = path.join(root, owner);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).sort()) {
      if (!file.endsWith(".json")) continue;
      const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      const slug = file.replace(/\.json$/, "");
      const record = serverRecord(owner, slug, data, verifications);
      if (!record) continue;
      servers.push(record);
      seen.add(record.id);
    }
  }
  const imported = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/imported-servers.json"), "utf8"));
  for (const data of imported) {
    const id = `${data.owner}/${data.slug}`;
    if (!data.owner || !data.slug || seen.has(id)) continue;
    const record = serverRecord(data.owner, data.slug, data, verifications);
    if (!record) continue;
    servers.push(record);
    seen.add(id);
  }
  servers.sort((a, b) => a.id.localeCompare(b.id));
  const skills = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/skills.json"), "utf8"))
    .map((skill) => ({
      slug: skill.slug,
      name: skill.name,
      summary: clip(skill.summary_en, 200),
      summary_zh: clip(skill.summary_zh || "", 200),
      category: skill.group,
      repo: skill.repo,
      license: skill.license,
      url: `${SITE}/skills/${skill.slug}/`,
      added: String(skill.added || "").slice(0, 10),
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  return { servers, skills };
}

export function writeMcpCatalog() {
  const catalog = buildMcpCatalog();
  const file = path.join(ROOT, "worker/mcp-catalog.json");
  fs.writeFileSync(file, `${JSON.stringify(catalog)}\n`);
  return { file, servers: catalog.servers.length, skills: catalog.skills.length, bytes: fs.statSync(file).size };
}
