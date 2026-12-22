/**
 * Chooses which version of this server a local MCP host such as Claude Desktop runs, for testing.
 *
 *   npm run desktop                  show what is selected, and the Claude Desktop settings
 *   npm run desktop -- latest        the highest vMAJOR.MINOR.PATCH tag
 *   npm run desktop -- rc            the newest tag with text after the last number (v0.5.0-rc1)
 *   npm run desktop -- main          main as it is on GitHub
 *   npm run desktop -- <ref>         any branch, tag, or commit
 *
 * Each version is built in its own folder beside the main checkout (`<checkout>-desktop/builds/`),
 * and the link `current` points at the selected one. The host is configured once, with the path
 * through `current`; switching moves the link only after the new build has started successfully,
 * so a broken build leaves the selected version as it was. The checkout itself is never touched.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { basename, delimiter, dirname, join } from "node:path";

const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
const PRERELEASE_TAG = /^v\d+\.\d+\.\d+.+$/;
/** Builds kept on disk, the selected one included, so switching back is instant. */
const KEEP = 4;
const LABEL_FILE = ".desktop-ref";

/** The newest release (`latest`) or prerelease (`rc`) among tags listed newest first. */
export function pickTag(channel: "latest" | "rc", newestFirst: string[]): string | undefined {
  const form = channel === "latest" ? RELEASE_TAG : PRERELEASE_TAG;
  return newestFirst.find((tag) => form.test(tag));
}

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function commitOf(ref: string): string | undefined {
  try {
    return execFileSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], {
      encoding: "utf8",
    }).trim();
  } catch {
    return undefined;
  }
}

/** The commit for a channel name or ref, and how to describe it. */
function resolve(name: string): { commit: string; label: string } {
  let refs: string[];
  if (name === "latest" || name === "rc") {
    const tag = pickTag(name, git("tag", "--list", "--sort=-v:refname").split("\n"));
    if (!tag) throw new Error(`there is no ${name === "rc" ? "prerelease" : "release"} tag yet`);
    refs = [`refs/tags/${tag}`];
  } else if (name === "main") {
    refs = ["refs/remotes/origin/main"]; // the local main may be behind
  } else {
    refs = [`refs/heads/${name}`, `refs/remotes/origin/${name}`, `refs/tags/${name}`, name];
  }
  for (const ref of refs) {
    const commit = commitOf(ref);
    if (commit) return { commit, label: ref.replace(/^refs\/(heads|tags|remotes)\//, "") };
  }
  throw new Error(`no branch, tag, or commit called ${name}`);
}

function build(commit: string, folder: string): void {
  const run = (command: string, args: string[]) =>
    execFileSync(command, args, { cwd: folder, stdio: ["ignore", "ignore", "inherit"] });
  mkdirSync(folder, { recursive: true });
  try {
    const archive = join(folder, "source.tar");
    git("archive", "--format=tar", `--output=${archive}`, commit);
    run("tar", ["-xf", archive]);
    rmSync(archive);
    run("npm", ["ci", "--no-audit", "--no-fund", "--loglevel=error"]);
    run("npm", ["run", "--silent", "build"]);
    run("npm", ["run", "--silent", "smoke"]); // starts it over stdio, as the host will
    run("npm", ["prune", "--omit=dev", "--no-audit", "--no-fund", "--loglevel=error"]);
  } catch (error) {
    rmSync(folder, { recursive: true, force: true });
    throw error;
  }
}

/** `node` as found on the PATH: unlike process.execPath, it survives a Homebrew upgrade. */
function nodePath(): string {
  const found = (process.env.PATH ?? "")
    .split(delimiter)
    .map((folder) => join(folder, "node"))
    .find((path) => existsSync(path));
  return found ?? process.execPath;
}

function describe(current: string): string {
  if (!existsSync(current)) return "Nothing is selected yet. Try: npm run desktop -- latest";
  const { version } = JSON.parse(readFileSync(join(current, "package.json"), "utf8")) as {
    version: string;
  };
  const label = readFileSync(join(current, LABEL_FILE), "utf8").trim();
  return `Selected: ${label} (server ${version}, commit ${basename(realpathSync(current))})`;
}

function main(): void {
  const checkout = dirname(git("rev-parse", "--path-format=absolute", "--git-common-dir"));
  const home = `${checkout}-desktop`;
  const builds = join(home, "builds");
  const current = join(home, "current");
  const name = process.argv[2];

  if (name) {
    try {
      git("fetch", "--quiet", "--tags", "origin");
    } catch {
      console.error("Could not reach GitHub; using the branches and tags already here.");
    }
    const { commit, label } = resolve(name);
    const folder = join(builds, commit.slice(0, 12));
    if (!existsSync(join(folder, LABEL_FILE))) {
      console.log(`Building ${label} …`);
      rmSync(folder, { recursive: true, force: true }); // left by an interrupted build
      build(commit, folder);
    }
    writeFileSync(join(folder, LABEL_FILE), `${label}\n`);
    utimesSync(folder, new Date(), new Date());
    const link = `${current}.new`;
    rmSync(link, { force: true });
    symlinkSync(folder, link);
    renameSync(link, current);

    const byLastUse = readdirSync(builds)
      .map((entry) => join(builds, entry))
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
    for (const old of byLastUse.slice(KEEP)) rmSync(old, { recursive: true, force: true });
  }

  console.log(describe(current));
  if (name) {
    console.log("Quit Claude Desktop completely and open it again to use it.");
  } else {
    const firms = { command: nodePath(), args: [join(current, "dist", "index.js")] };
    console.log("\nClaude Desktop settings (needed once; Settings > Developer > Edit Config):");
    console.log(JSON.stringify({ mcpServers: { firms } }, null, 2));
  }
}

if (process.argv[1] === import.meta.filename) {
  try {
    main();
  } catch (error) {
    console.error(`desktop: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
