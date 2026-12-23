import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { AUTHOR_HUBS, SERVICE_HUBS } from "../src/content/hubs.ts";
import {
  authorHubBySlug,
  authorHubPages,
  hubEligible,
  hubIndexable,
  hubsForServer,
  hubsForSkill,
  serviceHubBySlug,
  serviceHubPages,
} from "../src/lib/hubs.ts";
import { primaryInstallCommand } from "../src/lib/install.ts";
import { sitemapGroups } from "../src/lib/sitemap-build.ts";
import { workerRoute } from "../src/lib/worker-route.ts";

const banned = /marketplace|市场|第一|唯一|最好/;

test("hub index eligibility is two listings or an official server", () => {
  assert.equal(hubEligible(1, false), false);
  assert.equal(hubEligible(1, true), true);
  assert.equal(hubEligible(2, false), true);
  assert.equal(hubEligible(0, false), false);
});

test("hubs are indexed only with three listings and a written intro", () => {
  const intro = "A written intro that is long enough to count as unique copy for this hub page, with the listings named below.";
  assert.equal(hubIndexable(2, intro), false);
  assert.equal(hubIndexable(3, "Too short."), false);
  assert.equal(hubIndexable(3, intro), true);
  const services = serviceHubPages();
  const authors = authorHubPages();
  assert.ok(services.length >= 10 && services.length <= 16);
  assert.ok(authors.length >= 10 && authors.length <= 16);
  const groups = sitemapGroups("2026-12-16");
  const blob = [...groups.core, ...groups.servers, ...groups.skills, ...groups.guides].join("\n");
  assert.match(blob, /\/servers\/stripe\/agent-toolkit\//);
  for (const hub of [...services, ...authors]) {
    const path = hub.enPath;
    if (hub.indexable) {
      assert.match(blob, new RegExp(`justmcp\\.openany\\.si${path.replaceAll("/", "\\/")}`), hub.slug);
      assert.match(blob, new RegExp(`justmcp\\.openany\\.si/zh${path.replaceAll("/", "\\/")}`), hub.slug);
    } else {
      assert.doesNotMatch(blob, new RegExp(`justmcp\\.openany\\.si${path.replaceAll("/", "\\/")}`), hub.slug);
    }
  }
  assert.equal(serviceHubBySlug("stackoverflow").indexable, false);
  assert.equal(serviceHubBySlug("fetch").indexable, true);
  assert.equal(serviceHubBySlug("supabase").indexable, true);
  assert.equal(serviceHubBySlug("codex").indexable, false);
  assert.equal(serviceHubBySlug("stripe").indexable, true);
});

test("service hubs only name real listings and do not overlap", () => {
  const seenServers = new Map<string, string>();
  const seenSkills = new Map<string, string>();
  for (const hub of serviceHubPages()) {
    const blob = `${hub.def.lede_en}\n${hub.def.lede_zh}\n${(hub.def.faqs_en ?? []).map((item) => `${item.q} ${item.a}`).join("\n")}\n${(hub.def.faqs_zh ?? []).map((item) => `${item.q} ${item.a}`).join("\n")}`;
    assert.equal(banned.test(blob), false, hub.slug);
    for (const server of [...hub.official, ...hub.vendor, ...hub.community]) {
      const id = `${server.owner}/${server.slug}`;
      assert.equal(seenServers.has(id), false, `${id} is on ${seenServers.get(id)} and ${hub.slug}`);
      seenServers.set(id, hub.slug);
      assert.equal(hubsForServer(server).services.some((item) => item.slug === hub.slug), true);
    }
    for (const skill of hub.skills) {
      assert.equal(seenSkills.has(skill.slug), false, `${skill.slug} is on ${seenSkills.get(skill.slug)} and ${hub.slug}`);
      seenSkills.set(skill.slug, hub.slug);
      assert.equal(hubsForSkill(skill).services.some((item) => item.slug === hub.slug), true);
    }
    assert.equal(hub.listingCount, hub.official.length + hub.vendor.length + hub.community.length + hub.skills.length);
    assert.equal(hub.eligible, hub.listingCount >= 2 || hub.hasOfficial);
    assert.equal(hub.hasOfficial, hub.official.length > 0);
  }
  assert.equal(SERVICE_HUBS.length, serviceHubPages().length);
});

test("search-console brands and the largest clusters resolve", () => {
  const stripe = serviceHubBySlug("stripe");
  assert.equal(stripe.hasOfficial, true);
  assert.equal(stripe.eligible, true);
  const stripeServer = stripe.official[0];
  assert.ok(stripeServer);
  assert.equal(stripeServer.install.url, "https://mcp.stripe.com");
  assert.ok(stripe.skills.some((skill) => skill.slug === "stripe-docs"));
  assert.equal(primaryInstallCommand(stripeServer), "https://mcp.stripe.com");

  const fetchHub = serviceHubBySlug("fetch");
  const fetchServer = fetchHub.official[0];
  assert.ok(fetchServer);
  assert.equal(fetchHub.listingCount, 3);
  assert.equal(fetchHub.hasOfficial, true);
  assert.equal(fetchHub.eligible, true);
  assert.equal(primaryInstallCommand(fetchServer), "uvx mcp-server-fetch");
  assert.ok(fetchHub.community.some((server) => server.owner === "siopenany" && server.slug === "web-content-extraction-mcp"));
  const supabaseHub = serviceHubBySlug("supabase");
  assert.equal(supabaseHub.official[0]?.install.url, "https://mcp.supabase.com/mcp");
  assert.ok(supabaseHub.skills.some((skill) => skill.slug === "supabase-postgres-best-practices"));

  const stack = serviceHubBySlug("stackoverflow");
  assert.equal(stack.listingCount, 1);
  assert.equal(stack.hasOfficial, false);
  assert.equal(stack.eligible, false);
  assert.equal(stack.community[0]?.owner, "siopenany");

  const codex = serviceHubBySlug("codex");
  assert.equal(codex.skills.map((skill) => skill.slug).join(","), "migrate-to-codex");
  assert.equal(codex.hasOfficial, false);
  assert.equal(codex.eligible, false);

  const google = serviceHubBySlug("google");
  assert.ok(google.skills.length >= 60);
  assert.equal(google.community[0]?.owner, "foreverworks");
  assert.equal(google.eligible, true);

  const cloudflare = serviceHubBySlug("cloudflare");
  assert.equal(cloudflare.official[0]?.install.url, "https://mcp.cloudflare.com/mcp");
  assert.ok(cloudflare.skills.length >= 20);

  const vercel = serviceHubBySlug("vercel");
  assert.equal(vercel.official.length, 0);
  assert.ok(vercel.skills.some((skill) => skill.slug === "react-best-practices"));
  assert.ok(vercel.skills.some((skill) => skill.slug === "next-dev-loop"));
  assert.equal(vercel.eligible, true);
});

test("author hubs follow repository orgs and link back", () => {
  const authors = authorHubPages();
  assert.equal(authors.length, AUTHOR_HUBS.length);
  const openany = authorHubBySlug("siopenany");
  assert.ok(openany.servers.length >= 100);
  assert.equal(openany.skills.length, 0);
  assert.equal(openany.eligible, true);
  assert.equal(openany.indexable, true);
  const labs = authorHubBySlug("vercel-labs");
  const react = labs.skills.find((skill) => skill.slug === "react-best-practices");
  assert.ok(react);
  assert.equal(hubsForSkill(react).author?.slug, "vercel-labs");
  const stack = hubsForServer({ owner: "siopenany", slug: "stackoverflow-question-research-mcp" });
  assert.equal(stack.author?.slug, "siopenany");
  assert.equal(stack.services.map((hub) => hub.slug).join(","), "stackoverflow");
  const blob = authors.map((hub) => `${hub.def.lede_en}\n${hub.def.lede_zh}`).join("\n");
  assert.equal(banned.test(blob), false);
});

test("hub URLs do not take the MCP endpoint or the registry API", () => {
  assert.equal(workerRoute("/mcp"), "mcp");
  assert.equal(workerRoute("/mcp/"), "mcp");
  assert.equal(workerRoute("/mcp/stripe/"), "asset");
  assert.equal(workerRoute("/mcp/stripe"), "asset");
  assert.equal(workerRoute("/zh/mcp/stripe/"), "asset");
  assert.equal(workerRoute("/authors/vercel-labs/"), "asset");
  assert.equal(workerRoute("/v0.1/servers"), "registry");
  assert.equal(workerRoute("/v0.1/"), "registry");
  assert.equal(workerRoute("/api/"), "public-api");
  assert.equal(workerRoute("/api/v1/servers.json"), "public-api");
  assert.equal(workerRoute("/api/views"), "views");
  const wrangler = fs.readFileSync("wrangler.jsonc", "utf8");
  assert.match(wrangler, /"\/mcp"/);
  assert.match(wrangler, /"\/mcp\/"/);
  assert.doesNotMatch(wrangler, /\/mcp\/\*/);
});
