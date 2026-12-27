// Copies the academy's data and uploaded files to a folder on this computer.
// It only reads. Files never change once stored, so later runs fetch new ones.
//   node scripts/monsterasp/backup.mjs <env file> <backup folder>
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gateway } from "../bridge.mjs";

const [envFile, folder] = process.argv.slice(2);
if (!envFile || !folder) throw Error("Usage: node scripts/monsterasp/backup.mjs <env file> <backup folder>");
for (const line of readFileSync(envFile, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const at = line.indexOf("=");
  if (at > 0) process.env[line.slice(0, at).trim()] = line.slice(at + 1).trim();
}
mkdirSync(join(folder, "files"), { recursive: true });

const data = await gateway("snapshot");
if (!data?.rows?.length || !data.users?.length) throw Error("The data came back empty: nothing was saved.");
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
const name = `data-${stamp}.json`;
writeFileSync(join(folder, name), JSON.stringify(data));
console.log(`${name}: ${data.users.length} accounts, ${data.rows.length} records, revision ${data.version}`);

// Two at a time: the data service also answers the live site.
const wanted = data.rows.filter((r) => r.kind === "file").map((r) => r.id);
const missing = wanted.filter((id) => !existsSync(join(folder, "files", id)));
const next = missing.values(), failed = [];
let done = 0;
await Promise.all([1, 2].map(async () => {
  for (const id of next) {
    const to = join(folder, "files", id);
    try {
      // A dropped connection can end a file early without an error, so a file
      // is kept only once two downloads agree on its length.
      let bytes, last = -1;
      for (let i = 0; i < 6 && bytes?.length !== last; i++) {
        last = bytes?.length ?? -1;
        bytes = await gateway("download", { id }).then(async (b) => Buffer.from(await b.arrayBuffer())).catch(() => undefined);
      }
      if (!bytes || bytes.length !== last) throw Error("could not be downloaded whole");
      writeFileSync(to + ".part", bytes);
      renameSync(to + ".part", to);
      if (++done % 100 === 0) console.log(done + " files");
    } catch (e) {
      failed.push(id + " " + e.message);
    }
  }
}));
const bytes = wanted.reduce((n, id) => n + (existsSync(join(folder, "files", id)) ? statSync(join(folder, "files", id)).size : 0), 0);
console.log(`files: ${wanted.length} listed, ${done} new, ${failed.length} failed, ${(bytes / 1e6).toFixed(0)} MB`);
if (failed.length) {
  console.log(failed.slice(0, 10).join("\n"));
  process.exitCode = 1;
}
