import assert from "node:assert/strict";
import test from "node:test";
import { envPlaceholder, presentEnv } from "../src/lib/env.ts";
import { primaryInstallCommand } from "../src/lib/install.ts";
import type { Listing } from "../src/lib/load.ts";

test("env defaults are split out and secrets stay hidden", () => {
  const home = presentEnv({
    name: "MATTERING_HOME",
    description: "Folder for your organisation key and negotiations. Default: ~/.mattering",
  });
  assert.equal(home.defaultValue, "~/.mattering");
  assert.equal(home.description.includes("Default:"), false);
  assert.equal(envPlaceholder({ name: "MATTERING_HOME", description: home.description, default: home.defaultValue }), "~/.mattering");

  const secret = presentEnv({
    name: "OPENANY_API_KEY",
    secret: true,
    required_for: "data tools",
    description: "Needed for the data tools. Default: sk-live",
  });
  assert.equal(secret.defaultValue, "");
  assert.equal(secret.required, true);
  assert.equal(envPlaceholder({ name: "OPENANY_API_KEY", secret: true, description: "Needed for the data tools." }), "<YOUR_OPENANY_API_KEY>");

  const empty = presentEnv({ name: "MATTERING_API", description: "Mattering's API. Default:" });
  assert.equal(empty.defaultValue, "");
  assert.equal(envPlaceholder({ name: "MATTERING_API", description: "Mattering's API." }), "<YOUR_MATTERING_API>");
});

test("the prominent install line prefers the package command, then the remote URL", () => {
  const local = {
    slug: "mcp",
    owner: "layer-loop",
    install: { command: "npx", args: ["-y", "@mattering/mcp"], npm: "@mattering/mcp" },
  } as Listing;
  assert.equal(primaryInstallCommand(local), "npx -y @mattering/mcp");
  const remote = { slug: "hosted", owner: "layer-loop", install: { url: "https://mattering.ai/mcp" } } as Listing;
  assert.equal(primaryInstallCommand(remote), "https://mattering.ai/mcp");
});
