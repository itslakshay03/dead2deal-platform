#!/usr/bin/env node
/**
 * Turns `npm audit --json` output into something a person reads, and decides whether the build
 * should fail.
 *
 * Rules: every advisory is printed, in full, to the job log and summarised in the job summary.
 * Only high and critical fail the build, because a low-severity advisory in a transitive
 * dependency should be visible without stopping every deploy. Anything it does find is for a
 * person to decide on; this script never changes a version.
 *
 * Usage: node scripts/audit-summary.mjs /tmp/audit.json <label>
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const [, , file, label = 'package'] = process.argv;
const FAILING = new Set(['high', 'critical']);

// Advisories a person has read and accepted, with a review date. An accepted advisory is still
// printed, and stops being accepted once its reviewBy date passes, so a stale acceptance comes
// back to the top of the job instead of living forever in a file nobody reads.
const ALLOWLIST_PATH = join(dirname(fileURLToPath(import.meta.url)), 'audit-allowlist.json');
function loadAllowlist() {
  try {
    const parsed = JSON.parse(readFileSync(ALLOWLIST_PATH, 'utf8'));
    const today = new Date().toISOString().slice(0, 10);
    return (parsed.entries || []).map((e) => ({
      ...e,
      expired: Boolean(e.reviewBy) && e.reviewBy < today,
    }));
  } catch {
    return [];
  }
}
const allowlist = loadAllowlist();
const acceptedIds = new Set(allowlist.filter((e) => !e.expired).map((e) => e.id));

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    return { error: `Could not read audit output: ${err.message}` };
  }
}

const report = readJson(file);

if (report.error) {
  console.log(`### ${label}: audit did not run`);
  console.log(report.error);
  process.exit(1);
}

const meta = report.metadata?.vulnerabilities || {};
const advisories = Object.entries(report.vulnerabilities || {}).map(([name, v]) => ({
  name,
  severity: v.severity,
  direct: Boolean(v.isDirect),
  range: v.range || '',
  fix: v.fixAvailable === true ? 'yes' : (v.fixAvailable ? `${v.fixAvailable.name}@${v.fixAvailable.version}` : 'no'),
  via: (v.via || []).map((x) => (typeof x === 'string' ? x : `${x.title} (${x.url || 'no link'})`)).join('; '),
  ids: (v.via || []).filter((x) => typeof x === 'object').map((x) => (x.url || '').split('/').pop()).filter(Boolean),
}));

const order = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 };
advisories.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));

// A package is accepted only when every advisory behind it is on the allowlist. A wrapper
// package (prisma, @prisma/config) carries no advisory of its own: it inherits whatever the
// packages it pulls in carry, so acceptance is resolved through the chain.
const rawVulns = report.vulnerabilities || {};
const acceptMemo = new Map();
function packageAccepted(name, seen = new Set()) {
  if (acceptMemo.has(name)) return acceptMemo.get(name);
  const v = rawVulns[name];
  if (!v || seen.has(name)) return false;
  seen.add(name);
  const vias = v.via || [];
  const ok = vias.length > 0 && vias.every((x) => (
    typeof x === 'string'
      ? packageAccepted(x, seen)
      : acceptedIds.has((x.url || '').split('/').pop())
  ));
  acceptMemo.set(name, ok);
  return ok;
}
const isAccepted = (a) => packageAccepted(a.name);
const accepted = advisories.filter((a) => FAILING.has(a.severity) && isAccepted(a));
const blocking = advisories.filter((a) => FAILING.has(a.severity) && !isAccepted(a));

console.log(`### ${label}: ${advisories.length} package${advisories.length === 1 ? '' : 's'} with advisories`);
console.log('');
console.log(`critical ${meta.critical || 0}, high ${meta.high || 0}, moderate ${meta.moderate || 0}, low ${meta.low || 0}, total ${meta.total || 0}`);
console.log('');

if (advisories.length) {
  console.log('| package | severity | direct | affected versions | fix | advisory |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  for (const a of advisories) {
    console.log(`| ${a.name} | ${a.severity} | ${a.direct ? 'yes' : 'no'} | ${a.range} | ${a.fix} | ${a.via.replace(/\|/g, '/')} |`);
  }
  console.log('');
} else {
  console.log('No advisories reported for this package tree.');
  console.log('');
}

if (accepted.length) {
  console.log(`### ${label}: ${accepted.length} accepted advisor${accepted.length === 1 ? 'y' : 'ies'} (allowlisted, still reported)`);
  for (const a of accepted) {
    const entry = allowlist.find((e) => a.ids.includes(e.id));
    const why = entry?.why || 'carries no advisory of its own: it inherits the allowlisted ones below';
    console.log(`- ${a.name} (${a.severity}) - ${why} - review by ${entry?.reviewBy || 'see the inherited entry'}`);
  }
  console.log('');
}
for (const entry of allowlist.filter((e) => e.expired)) {
  console.log(`::warning::allowlist entry ${entry.id} (${entry.package}) passed its review date of ${entry.reviewBy}; it no longer suppresses anything.`);
}

if (blocking.length) {
  console.log(`::error::${label}: ${blocking.length} high or critical advisor${blocking.length === 1 ? 'y' : 'ies'} (${blocking.map((b) => `${b.name} ${b.severity}`).join(', ')}). Versions were not changed automatically; this needs a decision.`);
  process.exit(1);
}

if (advisories.length) {
  console.log(`::warning::${label}: ${advisories.length} advisor${advisories.length === 1 ? 'y' : 'ies'} below high severity. Reported, not blocking.`);
}
process.exit(0);
