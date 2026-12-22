import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = fileURLToPath(
  new URL("./check-file-tokens.js", import.meta.url)
);
const LIMIT_BYTES = 5000 * 4;

// A git hook exports GIT_DIR and friends, which would point these commands at
// the real repository.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_"))
);

let repo: string;

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: repo, env, stdio: "ignore" });

const write = (file: string, bytes: number) =>
  writeFileSync(join(repo, file), "a".repeat(bytes));

const check = (...files: string[]) =>
  spawnSync("node", [script, ...files], { cwd: repo, env, encoding: "utf8" });

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "check-file-tokens-"));
  git("init");
  write("big.$id.ts", LIMIT_BYTES + 400);
  git("add", "-A");
  git(
    ...["-c", "user.name=test", "-c", "user.email=test@example.com"],
    ...["-c", "commit.gpgsign=false", "commit", "-m", "start"]
  );
});

afterEach(() => rmSync(repo, { recursive: true, force: true }));

describe("check-file-tokens", () => {
  it("accepts an oversized file that shrank or did not change", () => {
    expect(check("big.$id.ts").status).toBe(0);
    write("big.$id.ts", LIMIT_BYTES + 200);
    expect(check("big.$id.ts").status).toBe(0);
  });

  it("rejects an oversized file that grew, by absolute path too", () => {
    write("big.$id.ts", LIMIT_BYTES + 401);
    expect(check("big.$id.ts").status).toBe(1);
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: repo,
      env,
      encoding: "utf8",
    }).trim();
    expect(check(join(root, "big.$id.ts")).status).toBe(1);
  });

  it("rejects a new file over the limit, and accepts one at it", () => {
    write("new.ts", LIMIT_BYTES);
    expect(check("new.ts").status).toBe(0);
    write("new.ts", LIMIT_BYTES + 1);
    expect(check("new.ts").status).toBe(1);
  });

  it("checks every file, untracked ones included, when none is named", () => {
    symlinkSync(".", join(repo, "link"));
    expect(check().status).toBe(0);
    write("new.ts", LIMIT_BYTES + 1);
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("new.ts");
    expect(result.stderr).not.toContain("big.$id.ts");
  });
});
