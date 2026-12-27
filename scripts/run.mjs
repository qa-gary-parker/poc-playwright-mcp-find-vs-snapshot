// Fixed calls, no model: saves every response an agent would get and counts its tokens.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { countTokens } from 'gpt-tokenizer';
import { anchors, pages } from './pages.mjs';

const ROUNDS = 3;
const PARALLEL = 4;
const CAP = 5;

async function withServer(fn) {
  const client = new Client({ name: 'experiment', version: '0' });
  await client.connect(new StdioClientTransport({
    command: 'node',
    args: ['node_modules/@playwright/mcp/cli.js', '--headless', '--isolated', '--viewport-size', '1280x720', '--output-dir', 'results/raw/files'],
    stderr: 'ignore',
  }));
  try {
    return await fn(async (name, args = {}) => {
      const r = await client.callTool({ name, arguments: args });
      const text = r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
      if (r.isError) throw new Error(`${name} ${JSON.stringify(args)}: ${text.slice(0, 300)}`);
      return text;
    });
  } finally {
    await client.close();
  }
}

const save = (round, id, step, text) => {
  mkdirSync(`results/raw/${round}`, { recursive: true });
  writeFileSync(`results/raw/${round}/${id}.${step}.txt`, text);
  return countTokens(text);
};
const matchCount = (text) => Number(text.match(/Found (\d+) match/)?.[1] ?? 0);

async function runPage(page, round) {
  return withServer(async (call) => {
    const row = { id: page.id, round, tokens: {}, enough: {}, matches: {} };
    const step = async (name, tool, args) => {
      const text = await call(tool, args);
      row.tokens[name] = save(round, page.id, name, text);
      row.enough[name] = page.answer.test(text);
      if (tool === 'browser_find') row.matches[name] = matchCount(text);
      return text;
    };
    await step('navigate', 'browser_navigate', { url: page.url });
    for (const text of page.todos ?? []) await call('browser_type', { element: 'New to-do', target: 'getByPlaceholder("What needs to be done?")', text, submit: true });
    await call('browser_wait_for', { text: page.ready });
    const full = await step('snapshot', 'browser_snapshot');
    if (!row.enough.snapshot) throw new Error(`${page.id}: the answer is not in the full snapshot`);
    row.lines = full.split('\n').length;
    const found = await step('exact', 'browser_find', { text: page.exact });
    await step('broad', 'browser_find', { text: page.broad });
    await step('broadCapped', 'browser_find', { text: page.broad, maxResults: CAP });
    if (!row.enough.exact) {
      // Best case: one snapshot of the closest parent in the find response that holds the answer.
      const at = found.split('\n').findIndex((l) => l.toLowerCase().includes(page.exact.toLowerCase()) && !l.startsWith('Found'));
      const lines = found.split('\n').slice(0, at + 1);
      let indent = Infinity;
      for (const line of lines.reverse()) {
        const own = line.search(/\S/);
        const ref = line.match(/\[ref=(\w+)\]/)?.[1];
        if (own >= indent) continue;
        indent = own;
        if (!ref) continue;
        // A scoped snapshot drops the refs outside it, so search again before the next parent.
        await call('browser_find', { text: page.exact });
        const text = await call('browser_snapshot', { target: ref });
        if (!page.answer.test(text)) continue;
        row.tokens.scoped = save(round, page.id, 'scoped', text);
        row.enough.scoped = true;
        const outer = found.match(/\[ref=(\w+)\]/)[1];
        row.outerRefAfterScoped = await call('browser_snapshot', { target: outer }).then(() => 'works', (e) => e.message.split('Error: ').pop());
        break;
      }
    }
    return row;
  });
}

async function runAnchor(a, round) {
  const total = { id: a.id, round };
  for (const mode of ['snapshot', 'find']) {
    total[mode] = await withServer(async (call) => {
      let n = 0;
      let tokens = 0;
      const step = async (tool, args) => {
        const text = await call(tool, args);
        tokens += save(round, `${a.id}-${mode}`, `${++n}`, text);
        return text;
      };
      const look = () => (mode === 'find' ? step('browser_find', { text: a.find }) : step('browser_snapshot'));
      await step('browser_navigate', { url: a.url });
      await call('browser_wait_for', { text: a.ready });
      let text = await look();
      if (a.click) {
        await step('browser_click', { element: 'Writing tests', target: text.match(a.click)[1] });
        text = await look();
      }
      if (!a.answer.test(text)) throw new Error(`${a.id} ${mode}: not verified`);
      return tokens;
    });
  }
  return total;
}

rmSync('results/raw', { recursive: true, force: true });
const jobs = [];
for (let round = 1; round <= ROUNDS; round++) {
  for (const p of pages) jobs.push(['pages', () => runPage(p, round)]);
  for (const a of anchors) jobs.push(['anchors', () => runAnchor(a, round)]);
}
const out = { pages: [], anchors: [] };
const errors = [];
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  for (let job; (job = jobs.shift());) {
    try { out[job[0]].push(await job[1]()); } catch (e) { errors.push(e.message); }
  }
}));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const order = [...pages, ...anchors].map((p) => p.id);
for (const k of ['pages', 'anchors']) out[k].sort((a, b) => a.round - b.round || order.indexOf(a.id) - order.indexOf(b.id));
const version = JSON.parse(readFileSync('node_modules/@playwright/mcp/package.json', 'utf8')).version;
writeFileSync('results/calls.json', JSON.stringify({ mcp: version, date: new Date().toISOString().slice(0, 10), rounds: ROUNDS, cap: CAP, ...out }, null, 2) + '\n');
