#!/usr/bin/env node
// Runs every expected verdict of one or more vectors files through any verifier, in any language.
//   node conformance.mjs [--json] <vectors.json>... -- <command> [args...]
// The command is started once per run: the run on stdin, the verdict on stdout (see README.md).
// Comparison rule: Appendix A.7 of the delivery-receipt spec. Exit code 0 only if every run conforms.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, dirname, join } from "node:path";

const argv = process.argv.slice(2);
const cut = argv.indexOf("--");
const files = argv.slice(0, cut < 0 ? undefined : cut).filter(a => a !== "--json");
const command = cut < 0 ? [] : argv.slice(cut + 1);
if (!files.length || !command.length) {
  console.error("usage: node conformance.mjs [--json] <vectors.json>... -- <command> [args...]");
  process.exit(2);
}
const TIMEOUT_MS = 30_000;
const LEVELS = ["integrity", "authentic", "trusted", "settlement", "delivery"];
const DEFINED = ["KEY_DIRECTORY_DIGEST_MISMATCH", "DELIVERY_UNCONFIRMED"]; // codes A.7 compares

const at = (doc, ptr) => ptr.split("/").slice(1).reduce((cur, raw) => {
  const k = raw.replace(/~1/g, "/").replace(/~0/g, "~");
  if (cur === null || typeof cur !== "object" || !Object.hasOwn(cur, k)) throw new Error(`unresolved pointer ${ptr}`);
  return cur[k];
}, doc);
const deref = (doc, v) => (v && typeof v === "object" && Object.keys(v).length === 1 && "$ref" in v ? at(doc, v.$ref) : v);

function call(run) {
  return new Promise(resolve => {
    const child = spawn(command[0], command.slice(1), { stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    const timer = setTimeout(() => { err = "timeout"; child.kill("SIGKILL"); }, TIMEOUT_MS);
    child.stdout.on("data", d => (out += d));
    child.stderr.on("data", d => (err += d));
    child.stdin.on("error", () => {});
    child.on("error", e => { clearTimeout(timer); resolve({ error: e.message }); });
    child.on("close", () => {
      clearTimeout(timer);
      try { resolve({ verdict: JSON.parse(out) }); } catch { resolve({ error: (err || "no JSON on stdout").trim().slice(0, 200) }); }
    });
    child.stdin.end(JSON.stringify(run));
  });
}

function differences(want, got, defined) {
  const out = [];
  const cmp = (name, a, b) => a === b || out.push(`${name}: expected ${JSON.stringify(a)}, got ${JSON.stringify(b)}`);
  for (const k of ["path", "valid", "longTermEvidence"]) cmp(k, want[k], got?.[k]);
  for (const l of LEVELS) if (l in want.levels) cmp(l, want.levels[l], got?.levels?.[l]);
  if (want.reason) {
    cmp("reason.level", want.reason.level, got?.reason?.level);
    if (defined.includes(want.reason.code)) cmp("reason.code", want.reason.code, got?.reason?.code);
  }
  return out;
}

// An overlay adds its members to a base file kept in the same directory, pinned by its SHA-256.
function load(file) {
  const doc = JSON.parse(readFileSync(file, "utf8"));
  if (!doc.overlayOn) return doc;
  const base = readFileSync(join(dirname(file), basename(doc.overlayOn.file)));
  if (createHash("sha256").update(base).digest("hex") !== doc.overlayOn.sha256) throw new Error(`${file}: its base file is not the one it was made for`);
  return { ...JSON.parse(base), ...doc };
}

const jobs = [];
for (const file of files) {
  const doc = load(file);
  if (!doc.expectedVerdicts?.length) throw new Error(`${file} has no expectedVerdicts`);
  const defined = [...DEFINED, ...(doc.definedCodes ?? [])];
  for (const want of doc.expectedVerdicts) {
    const inputs = Object.fromEntries(Object.entries(want.inputs).map(([k, v]) => [k, deref(doc, v)]));
    jobs.push({ want, defined, run: { id: want.id, path: want.path, offline: want.offline === true, inputs } });
  }
}
const results = new Array(jobs.length);
let next = 0;
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
  while (next < jobs.length) {
    const n = next++;
    const { want, defined, run } = jobs[n];
    const { verdict, error } = await call(run);
    results[n] = { id: want.id, differences: error ? [`verifier error: ${error}`] : differences(want, verdict, defined) };
  }
}));
const passed = results.filter(r => !r.differences.length).length;
if (argv.slice(0, cut).includes("--json")) console.log(JSON.stringify({ passed, total: results.length, results }, null, 2));
else {
  for (const r of results) {
    console.log(`${r.differences.length ? "FAIL" : "ok  "} ${r.id}`);
    for (const d of r.differences) console.log(`       ${d}`);
  }
  console.log(`\n${passed}/${results.length} runs conform`);
}
process.exit(passed === results.length ? 0 : 1);
