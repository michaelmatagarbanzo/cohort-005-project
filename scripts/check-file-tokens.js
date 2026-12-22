// Fails when a file is too big for an agent to read and edit in one go, and
// bigger than it is at HEAD. A file that was already too big may shrink or
// stay the same size, so a small change does not force an unrelated split.
// Tokens are estimated as bytes / 4, which is close enough for code.
// Usage: node scripts/check-file-tokens.js [<file>...]
// With no files, it checks every file git tracks or would track.

import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";

const MAX_TOKENS = 5000;
const BYTES_PER_TOKEN = 4;

// Generated files that nobody edits by hand, and workflow files, which
// GitHub reads as one file each and which cannot be split.
const IGNORED = [
  /(^|\/)package-lock\.json$/,
  /^drizzle\//,
  /^\.github\/workflows\/[^/]+\.yml$/,
];

const isBinary = (contents) => contents.subarray(0, 8000).includes(0);

// Symlinks are checked at their target; a deleted file has nothing to check.
const isRegularFile = (file) =>
  lstatSync(file, { throwIfNoEntry: false })?.isFile() ?? false;

const allFiles = () => [
  ...new Set(
    execFileSync(
      "git",
      ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
    )
      .split("\0")
      .filter(Boolean)
  ),
];

// 0 for a file that is not at HEAD, so a new file gets no allowance.
const bytesAtHead = (file) => {
  try {
    return Number(
      execFileSync("git", ["cat-file", "-s", `HEAD:./${file}`], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      })
    );
  } catch {
    return 0;
  }
};

const named = process.argv.slice(2);
const oversized = (named.length > 0 ? named : allFiles())
  .map((file) => file.replaceAll("\\", "/").replace(`${process.cwd()}/`, ""))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)))
  .filter(isRegularFile)
  .map((file) => ({ file, contents: readFileSync(file) }))
  .filter(({ contents }) => !isBinary(contents))
  .map(({ file, contents }) => ({
    file,
    bytes: contents.length,
    tokens: Math.ceil(contents.length / BYTES_PER_TOKEN),
  }))
  .filter(({ tokens }) => tokens > MAX_TOKENS)
  .filter(({ file, bytes }) => bytes > bytesAtHead(file));

if (oversized.length > 0) {
  console.error(
    `These files are over ${MAX_TOKENS} tokens (bytes / 4) and bigger than at HEAD:\n`
  );
  for (const { file, tokens } of oversized) {
    console.error(`  ${file}: ~${tokens} tokens`);
  }
  console.error(`
Split each file, or move your addition into its own file so this one does not
grow, before you commit. Do not delete code or squash it onto fewer
lines to get under the limit.

How to split:
- Find the seams. Look for groups of functions, components, or tests that
  change together and share little with the rest of the file.
- Route modules (app/routes/*): keep the loader, action, and page component in
  the route file. Move the business logic into a module in app/modules/ and
  sub-components into their own files in app/components/.
- Logic that is already in a module (app/modules/<name>/): split it into more
  files under lib/. Keep the entry points (index.ts, index.server.ts) small. Do
  not add a barrel file. See app/modules/README.md.
- Tests: split by the behaviour under test, one file per area (for example
  <name>.refunds.test.ts, <name>.permissions.test.ts). Move shared fixtures
  into a fixtures file in the same tests/ folder.
- Scripts and seed data: move large data literals into their own files and
  import them.

When you are done, run \`npm run check\` and commit again.`);
  process.exit(1);
}
