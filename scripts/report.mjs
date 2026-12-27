// Medians and ratios from results/calls.json -> results/summary.md. Makes no browser calls.
import { readFileSync, writeFileSync } from 'node:fs';
import { countTokens } from 'gpt-tokenizer';
import { pages } from './pages.mjs';

const data = JSON.parse(readFileSync('results/calls.json', 'utf8'));
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const f = (n) => n.toLocaleString('en-GB');
const x = (n) => `${n < 10 ? n.toFixed(1) : Math.round(n)}x`;
const spread = (a) => (Math.min(...a) === Math.max(...a) ? f(a[0]) : `${f(median(a))} (${f(Math.min(...a))}-${f(Math.max(...a))})`);

const rows = pages.map((p) => {
  if (!p.task.toLowerCase().includes(p.exact.toLowerCase())) throw new Error(`${p.id}: the task does not name "${p.exact}"`);
  const runs = data.pages.filter((r) => r.id === p.id);
  if (runs.length !== data.rounds) throw new Error(`${p.id}: ${runs.length} rounds`);
  const all = (k) => runs.map((r) => r.tokens[k]);
  const m = (k) => median(all(k));
  const same = (k) => {
    const v = new Set(runs.map((r) => r.enough[k]));
    if (v.size !== 1) throw new Error(`${p.id} ${k}: rounds disagree on the answer`);
    return [...v][0];
  };
  const look = m('exact') + (same('exact') ? 0 : m('scoped'));
  return {
    p, all, m, same, look,
    matches: median(runs.map((r) => r.matches.broad)),
    lookRatio: m('snapshot') / look,
    taskRatio: (m('navigate') + m('snapshot')) / (m('navigate') + look),
    broadRatio: m('snapshot') / m('broad'),
    broadTaskRatio: (m('navigate') + m('snapshot')) / (m('navigate') + m('broad')),
  };
}).sort((a, b) => a.taskRatio - b.taskRatio);

const file = readFileSync('results/raw/1/source-file.exact.txt', 'utf8');
const node = file.split('\n').find((l) => l.includes('textbox "file content"'));
const anchor = (id) => {
  const r = data.anchors.filter((a) => a.id === id);
  const s = median(r.map((a) => a.snapshot));
  const n = median(r.map((a) => a.find));
  return `| ${id} | ${f(s)} | ${f(n)} | ${x(s / n)} |`;
};

const md = `# Results

@playwright/mcp ${data.mcp}, ${data.date}, ${data.rounds} rounds, medians (min-max where rounds differ). Tokens: gpt-tokenizer (o200k_base), responses only.

## Find with the exact text against a full snapshot

"Find path" is the find response, plus one snapshot of the parent element where the find response did not hold the answer. "Whole task" adds the navigate response to both sides.

| page type | snapshot | find | answer in find? | parent snapshot | find path | saving, look only | saving, whole task |
|---|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.p.type} | ${spread(r.all('snapshot'))} | ${spread(r.all('exact'))} | ${r.same('exact') ? 'yes' : 'no'} | ${r.same('exact') ? '-' : f(r.m('scoped'))} | ${f(r.look)} | ${x(r.lookRatio)} | ${x(r.taskRatio)} |`).join('\n')}

## Find with a common word

| page type | word | matches | snapshot | find | saving, look only | saving, whole task | answer in find? | find, first ${data.cap} matches | answer in first ${data.cap}? |
|---|---|---|---|---|---|---|---|---|---|
${[...rows].sort((a, b) => a.broadTaskRatio - b.broadTaskRatio).map((r) => `| ${r.p.type} | ${r.p.broad} | ${r.matches} | ${f(r.m('snapshot'))} | ${f(r.m('broad'))} | ${x(r.broadRatio)} | ${x(r.broadTaskRatio)} | ${r.same('broad') ? 'yes' : 'no'} | ${f(r.m('broadCapped'))} | ${r.same('broadCapped') ? 'yes' : 'no'} |`).join('\n')}

## The source file

The \`textbox "file content"\` line in the find response: ${f(countTokens(node))} of ${f(countTokens(file))} tokens.

## The two find tasks of poc-playwright-mcp-vs-cli on ${data.mcp}

| task | snapshot | find | saving |
|---|---|---|---|
${anchor('large-page')}
${anchor('docs')}
`;
writeFileSync('results/summary.md', md);
console.log(md);
