/**
 * Decides how a pushed version tag becomes a GitHub Release (ADR-0010 §5). Run by the Release
 * workflow; `tsx scripts/ts/release.ts <tag>` prints `key=value` lines for `$GITHUB_OUTPUT`.
 *
 * - Only a tag of exactly the form `vMAJOR.MINOR.PATCH` (numbers without leading zeros) is a
 *   release. Of those, the highest is the latest; a lower one (a patch to an older line) is a
 *   release that is not marked latest.
 * - A tag that starts like a version but has anything else in it (`v0.5.0-rc1`, `v0.5.0-test`,
 *   `v0.5.0.1`) is a prerelease and is never latest.
 * - Any other tag (`v0-iteration-1`) gets no Release.
 * - A release tag must be on `main` and must match the version in its own package.json.
 */
import { execFileSync } from "node:child_process";

export type ReleaseKind = "release" | "prerelease" | "skip";

export interface ReleasePlan {
  kind: ReleaseKind;
  latest: boolean;
}

const STRICT = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const VERSION_LIKE = /^v\d+\.\d+\.\d+/;

/** The three numbers of a strict `vX.Y.Z` tag, or undefined for any other tag. */
export function strictVersion(tag: string): [number, number, number] | undefined {
  const match = STRICT.exec(tag);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

function compare(a: [number, number, number], b: [number, number, number]): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** How `tag` is released, given every tag in the repository (which may or may not include it). */
export function planRelease(tag: string, allTags: string[]): ReleasePlan {
  const version = strictVersion(tag);
  if (!version) {
    return { kind: VERSION_LIKE.test(tag) ? "prerelease" : "skip", latest: false };
  }
  const higher = allTags.some((other) => {
    const v = strictVersion(other);
    return v !== undefined && compare(v, version) > 0;
  });
  return { kind: "release", latest: !higher };
}

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function main(): void {
  const tag = process.argv[2];
  if (!tag) throw new Error("usage: release.ts <tag>");
  const plan = planRelease(tag, git("tag", "--list").split("\n"));
  if (plan.kind === "release") {
    const pkg = JSON.parse(git("show", `${tag}:package.json`)) as { version: string };
    if (`v${pkg.version}` !== tag) {
      throw new Error(`${tag}: package.json at that tag says version ${pkg.version}`);
    }
    try {
      git("merge-base", "--is-ancestor", `${tag}^{commit}`, "origin/main");
    } catch {
      throw new Error(`${tag} is not on main; release tags mark commits on main`);
    }
  }
  console.log(`kind=${plan.kind}`);
  console.log(`latest=${plan.latest}`);
  console.error(`${tag}: ${plan.kind}${plan.latest ? ", latest" : ""}`);
}

if (process.argv[1] === import.meta.filename) main();
