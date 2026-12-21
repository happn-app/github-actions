import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

function compile(name: string, source: string, flags: string, shown = source): RegExp | undefined {
  if (source === "") return undefined;
  try {
    return new RegExp(source, flags);
  } catch {
    console.log(`::error::Invalid ${name} pattern: ${shown}`);
    process.exit(1);
  }
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

process.chdir(execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim());

const roots = process.env.DOCS_ROOTS ?? "";
const banned = compile("banned", process.env.DOCS_BANNED ?? "", "i");
const allowlist = compile("allowlist", process.env.DOCS_ALLOWLIST ?? "", "");
const rootPaths = compile("roots", roots === "" ? "" : `\`(?:${roots})/[A-Za-z0-9._/-]+\``, "g", roots);

function getFiles(): string[] {
  if (process.argv.length > 2) {
    return process.argv.slice(2);
  }

  const baseSha = process.env.BASE_SHA;
  const headSha = process.env.HEAD_SHA;

  if (process.env.GITHUB_ACTIONS || baseSha !== undefined || headSha !== undefined) {
    if (!baseSha || !headSha) {
      const eventName = process.env.GITHUB_EVENT_NAME ?? "this event";
      console.log(`::error::Docs hygiene runs on pull_request and merge_group events, not ${eventName}.`);
      process.exit(1);
    }
    const diff = execFileSync(
      "git",
      ["diff", "--name-only", "--diff-filter=d", `${baseSha}...${headSha}`, "--", "*.md"],
      { encoding: "utf8" }
    ).trim();

    return diff === "" ? [] : diff.split("\n");
  }

  return execFileSync("git", ["ls-files", "-z", "*.md"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file !== "");
}

const files = getFiles();

if (files.length === 0) {
  console.log(process.env.BASE_SHA && process.env.HEAD_SHA ? "No markdown changes." : "No markdown files to check.");
  process.exit(0);
}

if (process.env.BASE_SHA && process.env.HEAD_SHA) {
  console.log(`Checking ${files.length} file(s):`);
  for (const file of files) {
    console.log(`  ${file}`);
  }
}

let failed = false;
let warned = false;

for (const file of files) {
  if (!isFile(file) || /\/(build|node_modules|Pods)\//.test(file)) continue;

  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.log(`::error file=${file}::Could not read ${file}`);
    failed = true;
    continue;
  }

  if (banned && !allowlist?.test(file)) {
    text.split("\n").forEach((line, index) => {
      if (!banned.test(line)) return;
      console.log(`::error file=${file},line=${index + 1}::Banned token: ${line}`);
      failed = true;
    });
  }

  for (const [, link] of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(http|mailto:|#)/.test(link)) continue;
    const target = link.split("#")[0];
    if (target === "" || existsSync(join(dirname(file), target))) continue;
    console.log(`::warning file=${file}::Link target does not exist: ${target}`);
    warned = true;
  }

  if (!rootPaths) continue;
  const paths = new Set([...text.matchAll(rootPaths)].map(([path]) => path.slice(1, -1)));
  for (const path of [...paths].sort()) {
    if (/[*<>]/.test(path) || existsSync(path)) continue;
    console.log(`::warning file=${file}::Path does not exist: ${path}`);
    warned = true;
  }
}

if (warned) console.log("Unresolved links above are warnings, not failures: fix or adjust the doc.");
if (failed) {
  console.log("Documentation check failed: see the errors above.");
  process.exit(1);
}
console.log("Documentation check passed.");
