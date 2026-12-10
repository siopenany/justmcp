import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const skills = JSON.parse(readFileSync(new URL("../src/data/skills.json", import.meta.url), "utf8")) as {
  slug: string;
  summary_en: string;
  summary_zh: string;
  source_url: string;
  license: string;
  path: string;
  install: string;
  install_command: string;
  files: string[];
}[];

test("skill entries point at a confirmed SKILL.md and a named license", () => {
  const slugs = new Set<string>();
  for (const skill of skills) {
    assert.equal(slugs.has(skill.slug), false);
    slugs.add(skill.slug);
    assert.match(skill.source_url, /\/SKILL\.md$/);
    assert.match(skill.path, /SKILL\.md$/);
    assert.ok(skill.license === "Apache-2.0" || skill.license === "MIT");
    assert.match(skill.install_command, /^npx skills add https:\/\/github\.com\//);
    assert.ok(skill.files.includes("SKILL.md"));
    assert.equal(/marketplace/i.test(skill.summary_en + skill.summary_zh + skill.install + skill.install_command), false);
    assert.equal(/\b\d+\+?\s+skills\b/i.test(skill.summary_en), false);
  }
});
