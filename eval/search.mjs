import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {build} from 'esbuild';

const {values} = parseArgs({options:{
  label:{type:'string',default:'local'}, date:{type:'string',default:new Date().toISOString().slice(0,10)},
  'use-build':{type:'boolean'}, 'no-write':{type:'boolean'}, latency:{type:'boolean'},
  'check-ref':{type:'string'}, baseline:{type:'boolean'},
}});
if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || !/^[a-z0-9][a-z0-9-]*$/.test(values.label)) {
  throw new Error('Use a date in YYYY-MM-DD and a lowercase label.');
}
const node = (args, options = {}) => execFileSync(process.execPath, args, {encoding:'utf8', ...options});
if (values.baseline && (values.latency || values['check-ref'])) {
  throw new Error('Use the current browser build for timings or the reviewed-label guard.');
}
const reference = values.baseline ? JSON.parse(readFileSync('eval/results/2026-12-07-01-baseline.json','utf8')) : null;
if (!reference && !values['use-build']) execFileSync('npm',['run','build'],{stdio:'inherit'});
const queries = reference
  ? reference.rows.map(({ranked,...query})=>query)
  : JSON.parse(node(['scripts/python.mjs','eval/read-queries.py']));
const entries = JSON.parse(readFileSync(reference ? 'eval/baseline/index.json' : 'dist/search-index.json','utf8'));
const {outputFiles:[compiled]} = await build({
  entryPoints:[reference ? 'eval/baseline/search-rank.ts' : 'src/lib/search-rank.ts'],bundle:true, platform:'node',format:'esm',write:false,
});
const {createSearch, prepareSearchQuery, searchOutcome} = await import('data:text/javascript;base64,' + Buffer.from(compiled.contents).toString('base64'));
const rank = createSearch(entries);
const rows = queries.map(row => {
  const prepared = prepareSearchQuery(row.query);
  const matches = rank(prepared);
  const ranked = matches.map(item => item.hs6).filter(Boolean);
  if (reference) return {...row, ranked};
  return {...row, ranked, actual_outcome: searchOutcome(prepared, matches)};
});
const report = {
  format:reference ? 1 : 2,date:values.date,label:values.label,
  metrics:JSON.parse(node(['scripts/python.mjs','eval/metrics.py', ...(reference ? ['--historical'] : [])],{input:JSON.stringify(rows)})),
  rows,
};
console.log(JSON.stringify(report.metrics, null, 2));
if (reference) {
  assert.deepEqual(report.rows,reference.rows);
  assert.deepEqual(report.metrics,reference.metrics);
  console.log('All recorded baseline rows and metrics reproduced exactly.');
}

function lastReference(ref) {
  const files = ref === 'local'
    ? readdirSync('eval/results').map(name=>`eval/results/${name}`)
    : execFileSync('git',['ls-tree','-r','--name-only',ref,'eval/results'],{encoding:'utf8'}).trim().split('\n');
  return files.filter(file => /\/\d{4}-\d{2}-\d{2}-\w[\w-]*\.json$/.test(file) && !file.endsWith('-latency.json') && !file.endsWith('-baseline-replay.json')).sort().at(-1);
}
if (values['check-ref']) {
  // The PR's own versioned results also protect first-time labels if main has no benchmark yet.
  const references = values['check-ref'] === 'local' ? ['local'] : new Set([values['check-ref'], 'HEAD']);
  for (const ref of references) {
    const file = lastReference(ref);
    if (!file) {
      console.log(`No committed evaluation reference exists on ${ref} yet.`);
      continue;
    }
    const previous = JSON.parse(ref === 'local' ? readFileSync(file,'utf8') : execFileSync('git',['show',`${ref}:${file}`],{encoding:'utf8'}));
    const verdict = node(['scripts/python.mjs','eval/metrics.py','--check'], {input:JSON.stringify({previous,rows})});
    console.log(`Reference ${ref}: ${verdict.trim()}`);
  }
}
const prefix = `eval/results/${values.date}-${values.label}${reference ? '-baseline-replay' : ''}`;
if (!values['no-write']) writeFileSync(prefix+'.json',JSON.stringify(report,null,2)+'\n');
if (values.latency) {
  const {measure} = await import('./latency.mjs');
  const timings = await measure(queries);
  console.log(JSON.stringify(timings,null,2));
  if (!values['no-write']) writeFileSync(prefix+'-latency.json',JSON.stringify(timings,null,2)+'\n');
}
