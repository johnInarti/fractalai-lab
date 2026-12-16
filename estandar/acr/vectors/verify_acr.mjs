// verify_acr.mjs — runs the JavaScript verifier (acr.mjs) over vectors.json, reading the policy, the renewal records
// and the presentation from the JSON (not from gen.mjs state). Usage: node verify_acr.mjs [vectors.json]
import { readFileSync } from 'node:fs';
import { verifyBundle, unhex, policyFromJson, presentationFromJson, configError } from './acr.mjs';
const data = JSON.parse(readFileSync(process.argv[2] ?? new URL('./vectors.json', import.meta.url), 'utf8'));
const FIELDS = ['verdict', 'class', 'ordering', 'protection', 'artifacts', 'authority'];
let fails = 0;
for (const v of data.vectors) {
  const e = v.expected;
  // a refused configuration (K3b, K8) gives no verdict: it matches only a vector that expects CONFIG_REFUSED
  const ce = configError(v.policy);
  const DASH = { class: '-', ordering: '-', protection: '-', artifacts: '-', authority: '-' };
  const got = ce ? { verdict: 'CONFIG_REFUSED', ...DASH }
    : e.verdict === 'CONFIG_REFUSED' ? { verdict: 'configuration_accepted', ...DASH }
    : verifyBundle(unhex(v.bundle_hex), policyFromJson(v.policy), (v.renewals_hex ?? []).map(unhex), presentationFromJson(v.presentation ?? {}));
  // every field the vector states must match (vectors made before a field existed may omit it)
  const ok = FIELDS.every((k) => e[k] === undefined || got[k] === e[k]);
  fails += !ok;
  console.log(`${v.id.padEnd(4)} ${got.verdict.padEnd(30)} ${got.class.padEnd(14)} ${got.ordering.padEnd(14)} ${got.protection.padEnd(14)} ${got.artifacts.padEnd(14)} ${got.authority.padEnd(14)} ${ok ? 'PASS' : 'FAIL (expected ' + JSON.stringify(e) + ')' + (ce ? ' configuration refused: ' + ce : '')}`);
}
console.log(`${data.vectors.length - fails}/${data.vectors.length} vectors match the expected verdict, class, ordering, protection, artifacts and authority status`);
process.exit(fails ? 1 : 0);
