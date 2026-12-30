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

const [, , file, label = 'package'] = process.argv;
const FAILING = new Set(['high', 'critical']);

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
}));

const order = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 };
advisories.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));

const blocking = advisories.filter((a) => FAILING.has(a.severity));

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

if (blocking.length) {
  console.log(`::error::${label}: ${blocking.length} high or critical advisor${blocking.length === 1 ? 'y' : 'ies'} (${blocking.map((b) => `${b.name} ${b.severity}`).join(', ')}). Versions were not changed automatically; this needs a decision.`);
  process.exit(1);
}

if (advisories.length) {
  console.log(`::warning::${label}: ${advisories.length} advisor${advisories.length === 1 ? 'y' : 'ies'} below high severity. Reported, not blocking.`);
}
process.exit(0);
