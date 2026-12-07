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
const {createSearch, prepareSearchQuery} = await import('data:text/javascript;base64,' + Buffer.from(compiled.contents).toString('base64'));
const rank = createSearch(entries);
const rows = queries.map(row => ({...row,ranked:rank(prepareSearchQuery(row.query)).map(item => item.hs6).filter(Boolean)}));
const report = {
  format:1,date:values.date,label:values.label,
  metrics:JSON.parse(node(['scripts/python.mjs','eval/metrics.py'],{input:JSON.stringify(rows)})),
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
  const ref = values['check-ref'];
  const file = lastReference(ref);
  if (file) {
    const previous = JSON.parse(ref === 'local' ? readFileSync(file,'utf8') : execFileSync('git',['show',`${ref}:${file}`],{encoding:'utf8'}));
    const key = row => JSON.stringify([row.query,row.lang,row.source,row.expected_hs6]);
    const current = new Map(rows.filter(row=>row.label_status==='reviewed').map(row=>[key(row),row]));
    const reviewed = previous.rows.filter(row=>row.label_status==='reviewed');
    const matching = reviewed.filter(row=>current.has(key(row)));
    if (matching.length !== reviewed.length) {
      throw new Error('A reference judgment was removed or changed. Record a new owner-reviewed reference before gating.');
    }
    const correct = reviewed.filter(row=>current.get(key(row)).ranked[0]===row.expected_hs6).length;
    if (correct < previous.metrics.reviewed.top1_correct) throw new Error(`Reviewed top-1 fell to ${correct}/${reviewed.length} from ${previous.metrics.reviewed.top1_correct}/${reviewed.length}.`);
    console.log(reviewed.length ? `Reviewed top-1 regression check passed on ${reviewed.length} reference labels.` : 'Reviewed top-1 regression check awaits an owner-reviewed reference.');
  } else {
    console.log('No committed evaluation reference exists on this ref yet.');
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
