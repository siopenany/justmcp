import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/rules.mjs";

const schemaDir = path.join(ROOT, "public/schema");
fs.mkdirSync(schemaDir, { recursive: true });
fs.copyFileSync(path.join(ROOT, "schema/server.v1.json"), path.join(schemaDir, "server.v1.json"));
fs.copyFileSync(path.join(ROOT, "submit.md"), path.join(ROOT, "public/submit.md"));
