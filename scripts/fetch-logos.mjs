/**
 * Fill logo files for imported servers and skills.
 * Order for servers: registry icons, homepage icon, GitHub owner avatar.
 * Skills use the source repo owner's GitHub avatar.
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT, repoParts } from "./lib/rules.mjs";
import { firstSavedLogo, iconCandidates, siteIconCandidates } from "./lib/logos.mjs";

const serversPath = path.join(ROOT, "src/data/imported-servers.json");
const skillsPath = path.join(ROOT, "src/data/skills.json");

function headers() {
  const value = { accept: "application/vnd.github+json", "user-agent": "justmcp-import" };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
  if (token) value.authorization = `Bearer ${token}`;
  return value;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function registryRecord(sourceUrl) {
  if (!sourceUrl) return null;
  try {
    const response = await fetch(sourceUrl, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) return null;
    const body = await response.json();
    return body.server || body;
  } catch {
    return null;
  }
}

const servers = JSON.parse(fs.readFileSync(serversPath, "utf8"));
let serverLogos = 0;
for (const server of servers) {
  if (server.logo) continue;
  const parts = repoParts(server.repo);
  if (!parts) continue;
  const homepage = server.website || "";
  const storedIcons = Array.isArray(server.icon_urls) ? server.icon_urls : [];
  let recordIcons = storedIcons;
  if (recordIcons.length === 0 && !homepage) {
    await sleep(80);
    const record = await registryRecord(server.source_url);
    recordIcons = iconCandidates(record?.icons);
  }
  const urls = [
    ...recordIcons,
    ...(homepage ? await siteIconCandidates(homepage) : []),
    `https://github.com/${parts.owner}.png?size=128`,
  ];
  const saved = await firstSavedLogo(`mcp-${server.owner}-${server.slug}`, urls);
  if (!saved) continue;
  Object.assign(server, saved);
  serverLogos += 1;
}
fs.writeFileSync(serversPath, `${JSON.stringify(servers, null, 2)}\n`);

const skills = JSON.parse(fs.readFileSync(skillsPath, "utf8"));
let skillLogos = 0;
const avatarCache = new Map();
for (const skill of skills) {
  if (skill.logo) continue;
  const parts = repoParts(skill.repo);
  const owner = parts?.owner || skill.author;
  if (!owner) continue;
  let saved = avatarCache.get(owner.toLowerCase());
  if (!saved) {
    saved = await firstSavedLogo(`skill-${owner.toLowerCase()}`, [`https://github.com/${owner}.png?size=128`]);
    if (saved) avatarCache.set(owner.toLowerCase(), saved);
  }
  if (!saved) continue;
  skill.logo = saved.logo;
  if (saved.logo_webp) skill.logo_webp = saved.logo_webp;
  skill.logo_source = saved.logo_source;
  skillLogos += 1;
}
fs.writeFileSync(skillsPath, `${JSON.stringify(skills, null, 2)}\n`);
console.log(JSON.stringify({ serverLogos, skillLogos, servers: servers.length, skills: skills.length }));
