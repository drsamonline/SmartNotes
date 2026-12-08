#!/usr/bin/env node
/**
 * check-format-config.mjs — the format configuration's own guard.
 *
 * Why this file exists
 * --------------------
 * `package.json` has carried `"format": "prettier --write ."` with no `.prettierrc`
 * and no `.prettierignore`. That script WRITES, and nothing recorded what it was
 * allowed to write, so a plain `npm run format` would have rewritten
 * `pnpm-lock.yaml` and every `drizzle/meta/*.json` snapshot — measured on
 * 2026-11-27 with prettier 3.6.2 (`prettier --check .` lists both).
 *
 * The three open CI gates on this repo (type check, lint) each exist because a
 * script was defined and nothing ran it. This is the same hole one rung down: the
 * format script is defined, it writes, and nothing asserts its blast radius.
 *
 * What it asserts
 * ---------------
 *   1. `.prettierrc.json` parses and pins the style deliberately, rather than
 *      inheriting prettier's defaults by accident.
 *   2. Every generated or authoritative path is IGNORED — asked of prettier's own
 *      resolver via `getFileInfo({ ignorePath })`, not by grepping the ignore file.
 *      A text match would pass on a pattern prettier does not actually honour.
 *   3. A source file is NOT ignored, so the ignore list cannot be widened until
 *      the gate stops seeing the tree.
 *   4. The format gate is WIRED INTO CI and can fail — `test.yml` runs
 *      `npm run format:check` as a step of its own and no step of that workflow is
 *      `continue-on-error`. A check nobody runs is the hole this file is about;
 *      a check that cannot fail is the same hole with a green tick on it.
 *
 * The tree is formatted to this config as of chore/reformat, so the guard no
 * longer prints a pending-file count: there is nothing pending to report.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import prettier from "prettier";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rcPath = path.join(root, ".prettierrc.json");
const ignorePath = path.join(root, ".prettierignore");

let checks = 0;
let failures = 0;

function ok(name) {
  checks += 1;
  console.log(`  ok    ${name}`);
}

function bad(name, detail) {
  checks += 1;
  failures += 1;
  console.log(`  FAIL  ${name}`);
  console.log(`        ${detail}`);
}

// --- 1. the config is present and deliberate ---------------------------------

const PINNED = { printWidth: 100, trailingComma: "es5" };

let rc = null;
try {
  rc = JSON.parse(readFileSync(rcPath, "utf8"));
  ok(".prettierrc.json parses");
} catch (err) {
  bad(".prettierrc.json parses", `could not read or parse ${rcPath}: ${err.message}`);
}

if (rc) {
  for (const [key, want] of Object.entries(PINNED)) {
    const got = rc[key];
    if (got === want) {
      ok(`.prettierrc.json pins ${key} = ${JSON.stringify(want)}`);
    } else {
      bad(
        `.prettierrc.json pins ${key} = ${JSON.stringify(want)}`,
        `found ${JSON.stringify(got)}. Prettier's default would be inherited silently, ` +
          `which is the state this file exists to end.`
      );
    }
  }
}

// --- 2. every protected path is ignored --------------------------------------
//
// Each entry is [path, why]. The reason is the failure message: a guard that only
// says "not ignored" teaches nothing to whoever has to fix it.

const PROTECTED = [
  ["package-lock.json", "a formatter must never touch dependency resolution"],
  ["pnpm-lock.yaml", "a formatter must never touch dependency resolution"],
  [
    "drizzle/meta/_journal.json",
    "drizzle-kit reads this journal to decide what a migration contains",
  ],
  ["drizzle/meta/0000_snapshot.json", "drizzle-kit compares these snapshots"],
  [
    "patches/wouter@3.7.1.patch",
    "pnpm applies this patch to the published tarball; reformatted bytes stop applying",
  ],
  [
    ".github/workflows/test.yml",
    "prettier's YAML printer reflows `run:` scalars into a different script",
  ],
  ["client/public/__manus__/version.json", "written by the host runtime, not by hand"],
  ["MANIFEST.json", "written by tools/manifest.py; reformatting drifts every recorded blob sha"],
];

for (const [rel, why] of PROTECTED) {
  let info;
  try {
    info = await prettier.getFileInfo(path.join(root, rel), { ignorePath });
  } catch (err) {
    bad(`ignored: ${rel}`, `prettier could not resolve it: ${err.message}`);
    continue;
  }
  if (info.ignored) {
    ok(`ignored: ${rel}`);
  } else {
    bad(`ignored: ${rel}`, `prettier WOULD rewrite it — ${why}. Add it to .prettierignore.`);
  }
}

// --- 3. the ignore list has not swallowed the source -------------------------

const SOURCE = "shared/types.ts";
let srcInfo;
try {
  srcInfo = await prettier.getFileInfo(path.join(root, SOURCE), { ignorePath });
  if (srcInfo.ignored) {
    bad(
      `not ignored: ${SOURCE}`,
      "a source file is ignored, so the ignore list has widened until the format " +
        "check stops seeing the tree. An ignore list that hides the source disables " +
        "the gate it is supposed to scope."
    );
  } else {
    ok(`not ignored: ${SOURCE}`);
  }
} catch (err) {
  bad(`not ignored: ${SOURCE}`, `prettier could not resolve it: ${err.message}`);
}

// --- 4. the format gate is wired into CI, and it can fail -------------------
//
// `format:check` existing in package.json proves nothing: this repository has
// three gates that existed and ran nowhere. So the workflow is read as text with
// its full-line comments stripped — a step named in a comment is not a step — and
// the gate has to be a `run:` line that actually invokes it.

const WORKFLOW = ".github/workflows/test.yml";
let workflow = null;
try {
  workflow = readFileSync(path.join(root, WORKFLOW), "utf8");
  ok(`read ${WORKFLOW}`);
} catch (err) {
  bad(`read ${WORKFLOW}`, `could not read it: ${err.message}`);
}

if (workflow) {
  const live = workflow
    .split("\n")
    .filter((line) => !/^\s*#/.test(line))
    .join("\n");

  if (/^\s*run:\s*npm run format:check\s*$/m.test(live)) {
    ok(`${WORKFLOW} runs \`npm run format:check\` as a step`);
  } else {
    bad(
      `${WORKFLOW} runs \`npm run format:check\` as a step`,
      "the format gate is not wired into CI. A check nobody runs guards a " +
        "developer's machine, not the code — and the tree is formatted, so this " +
        "gate costs one step and catches the first un-formatted file."
    );
  }

  if (/continue-on-error:\s*true/.test(live)) {
    bad(
      "no step in the workflow is continue-on-error",
      "a gate marked continue-on-error reports a failure nobody has to fix, " +
        "which is the same as not running it."
    );
  } else {
    ok("no step in the workflow is continue-on-error");
  }
}

// --- 5. the version is PINNED, and the pin is the version that installs ------
//
// `"prettier": "^3.6.2"` is a range, not a pin. It resolved 3.9.9 in the lockfile,
// the tree was formatted by 3.9.9, and the gate's FIRST CI run then failed on four
// files that pass locally — the formatter's version was a matter of when the
// install happened. A gate whose formatter can move under it is not a gate, so the
// spec is exact here and this section holds all three copies of it together: the
// manifest, the lockfile's root entry (which `npm ci` compares against the
// manifest) and the resolved tree (which is what actually formats the files).
//
// The fourth copy is the prettier this file just imported. That is the one that
// matters most: if the guard checks the pin against a formatter that is not the one
// the gate runs, it is measuring its own copy and not the gate.

const EXACT = /^\d+\.\d+\.\d+$/;

function readJson(rel) {
  try {
    return JSON.parse(readFileSync(path.join(root, rel), "utf8"));
  } catch (err) {
    bad(`read ${rel}`, `could not read or parse it: ${err.message}`);
    return null;
  }
}

const manifest = readJson("package.json");
const lock = readJson("package-lock.json");

let pinned = null;

if (manifest) {
  const spec = manifest.devDependencies?.prettier;
  if (typeof spec === "string" && EXACT.test(spec)) {
    pinned = spec;
    ok(`package.json pins prettier to ${spec}`);
  } else {
    bad(
      "package.json pins prettier to an exact version",
      `found ${JSON.stringify(spec)}. A range lets the formatter change on the ` +
        `next install, so the format gate can go red on a tree nobody edited. ` +
        `Pin it with \`npm install --save-exact --save-dev prettier@<version>\`.`
    );
  }
}

if (lock && pinned) {
  const lockSpec = lock.packages?.[""]?.devDependencies?.prettier;
  if (lockSpec === pinned) {
    ok(`package-lock.json's root entry carries the same spec (${lockSpec})`);
  } else {
    bad(
      "package-lock.json's root entry carries the same spec as package.json",
      `the manifest says ${JSON.stringify(pinned)}, the lockfile says ` +
        `${JSON.stringify(lockSpec)}. \`npm ci\` refuses a tree where these two ` +
        `disagree, so the fix is the pair, not one of them.`
    );
  }

  const resolved = lock.packages?.["node_modules/prettier"]?.version;
  if (resolved === pinned) {
    ok(`package-lock.json resolves prettier ${resolved}, which is the pin`);
  } else {
    bad(
      "package-lock.json resolves the pinned version",
      `the pin is ${JSON.stringify(pinned)} but the lockfile installs ` +
        `${JSON.stringify(resolved)}. The pin is what CI installs, so a lockfile ` +
        `that resolves something else is the same drift one layer down.`
    );
  }
}

if (pinned) {
  if (prettier.version === pinned) {
    ok(`the imported prettier is ${prettier.version}, which is the pin`);
  } else {
    bad(
      "the imported prettier is the pinned version",
      `this guard imported prettier ${prettier.version} while the pin is ` +
        `${JSON.stringify(pinned)}. The guard would then be checking the config ` +
        `against a formatter the gate never runs. Re-install so they match.`
    );
  }
}

// --- verdict ----------------------------------------------------------------

if (failures > 0) {
  console.log(`\n${failures} of ${checks} check(s) failed.`);
  process.exit(1);
}

console.log(`\n${checks} check(s) passed.`);
