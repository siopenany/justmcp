import fs from "node:fs";
import path from "node:path";
import {
  categoriesIndex,
  publicServer,
  serverStaticPaths,
  serversIndex,
  skillsIndex,
} from "../src/lib/public-api.ts";
import { allListings } from "../src/lib/load.ts";

const dist = path.resolve("dist");

function writeJson(rel: string, data: unknown) {
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data)}\n`);
}

writeJson("api/v1/servers.json", serversIndex());
writeJson("api/v1/skills.json", skillsIndex());
writeJson("api/v1/categories.json", categoriesIndex());

const live = new Map(
  allListings()
    .filter((item) => item.status !== "deprecated")
    .map((item) => [`${item.owner}/${item.slug}`, item]),
);
for (const item of serverStaticPaths()) {
  const listing = live.get(`${item.params.owner}/${item.params.name}`);
  if (!listing) continue;
  writeJson(`api/v1/servers/${item.params.owner}/${item.params.name}.json`, publicServer(listing));
}

console.log(JSON.stringify({ publicApiServers: live.size }));
