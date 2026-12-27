// Builds the site for MonsterASP.NET and packs it as one ZIP for /wwwroot.
//   npm run pack:monsterasp                  review copy, hidden from search engines
//   npm run pack:monsterasp -- --production  the public site
// Secrets are never packed; they are set in the hosting control panel.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const here = join(root, "scripts/monsterasp");
const stage = process.argv.includes("--production") ? "production" : "preview";
const site = join(root, ".next/standalone");
const zip = resolve(root, "..", `monsterasp-${stage}.zip`);

function run(command, args, options = {}) {
  const r = spawnSync(command, args, { cwd: root, stdio: "inherit", ...options });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status || 1);
}
const env = { ...process.env, MONSTERASP: "1", VERCEL_ENV: stage };
run(process.execPath, ["scripts/dark-css.mjs"]);
run(process.execPath, ["scripts/board-data.mjs"]);
run(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], { env });

if (!existsSync(join(site, "server.js"))) throw Error("The standalone build is missing");
cpSync(join(root, ".next/static"), join(site, ".next/static"), { recursive: true });
cpSync(join(root, "public"), join(site, "public"), { recursive: true });
cpSync(join(here, "start.js"), join(site, "start.js"));
writeFileSync(join(site, "web.config"), readFileSync(join(here, "web.config"), "utf8").replace("__STAGE__", stage).replace("__SITE__", stage === "production" ? "https://arabiclightacademy.com" : "https://portal.arabiclightacademy.com"));
mkdirSync(join(site, "logs"), { recursive: true });
writeFileSync(join(site, "logs/readme.txt"), "Node.js output goes here when stdoutLogEnabled is true in web.config.\n");

// Nothing private may leave this computer.
let files = 0, bytes = 0;
const leaks = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (/^\.env|^\.test-|^\.git$|\.(pem|pfx|key)$/.test(e.name)) leaks.push(relative(site, path));
    if (e.isDirectory()) walk(path);
    else { files++; bytes += statSync(path).size; }
  }
})(site);
if (leaks.length) throw Error("Private files in the package: " + leaks.join(", "));

rmSync(zip, { force: true });
// Windows' own tar writes ZIP files; Git's tar does not.
run(join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-a", "-c", "-f", zip, "-C", site, ...readdirSync(site)]);
console.log(`\n${stage}: ${files} files, ${(bytes / 1048576).toFixed(1)} MB -> ${zip} (${(statSync(zip).size / 1048576).toFixed(1)} MB)`);
