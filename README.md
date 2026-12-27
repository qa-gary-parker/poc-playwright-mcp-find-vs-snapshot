# poc-playwright-mcp-find-vs-snapshot

**The question:** `browser_find` in place of a full snapshot cut the tokens of two tasks 19 and 128 times in [poc-playwright-mcp-vs-cli](https://github.com/qa-gary-parker/poc-playwright-mcp-vs-cli). Does that hold on 10 more page types, and where does the saving drop below 19x?

**The answer:** with the exact text from the task, `find` used fewer tokens on all 10 page types: from 3.2x fewer (a web form) to 267x fewer (an API reference). All ratios here are for the whole task: opening the page plus the look. Three page types were below 19x: the web form (3.2x), a small to-do app (3.7x) and a source file on GitHub (8.7x). The search text matters as much as the page. With a common word in place of the exact text, 9 of 10 page types were below 19x, and on the to-do app and a Wikipedia article `find` cost almost as much as the full snapshot.

> Exploratory PoC, throwaway by default.

## Method

- `@playwright/mcp` 0.0.88, Node 24, macOS, headless, viewport 1280x720. Run on 2026-12-27.
- `scripts/run.mjs` sends fixed calls to the MCP server. No model is involved. It saves every response in `results/raw/<round>/` and counts its tokens. 3 rounds; the tables show medians.
- Tokens: `gpt-tokenizer` (o200k_base). Only responses are counted, not the text of the calls or the tool definitions.
- 10 public pages, one lookup task per page (`scripts/pages.mjs`). For each page the script calls:
  - `browser_snapshot`: the full page.
  - `browser_find` with the exact text that the task names.
  - `browser_find` with a common word for that kind of page, and the same call with `maxResults: 5`.
- Each task has a check for its answer (a value to read, or the ref of the element to use). The script stops if the full snapshot does not hold the answer. For each `find` it records if the answer is in the response.
- Where the answer is not in the exact-text response, the script takes a snapshot of only the closest parent element that holds it (`browser_snapshot` with `target`), and adds those tokens to the `find` side.
- "Whole task" adds the `browser_navigate` response to both sides. The 19x and 128x of the first experiment were counted that way, so every comparison with 19x uses this ratio.

## Results

### Exact text

Find path = the `find` response plus the parent snapshot, if one was needed. Ranges in brackets where the rounds differ.

| page type | snapshot | find | answer in find? | parent snapshot | find path | saving, look only | saving, whole task |
|---|---|---|---|---|---|---|---|
| Web form | 623 (623-634) | 138 | yes | - | 138 | 4.5x | 3.2x |
| Small app (to-do list, 5 items) | 710 | 106 | yes | - | 106 | 6.7x | 3.7x |
| Source file on GitHub | 148,154 (148,154-148,178) | 16,993 (16,993-17,017) | yes | - | 16,993 | 8.7x | 8.7x |
| Search results | 11,316 (10,892-11,483) | 238 | yes | - | 238 | 48x | 28x |
| Dashboard | 10,881 | 233 | yes | - | 233 | 47x | 30x |
| Discussion thread | 35,721 | 329 | no | 444 | 773 | 46x | 41x |
| Product list (117 items) | 26,508 | 193 | no | 163 | 356 | 74x | 58x |
| Data grid | 22,910 (22,900-22,962) | 188 (188-189) | yes | - | 188 | 122x | 80x |
| Encyclopedia article | 87,516 (87,454-88,369) | 326 | yes | - | 326 | 268x | 203x |
| API reference | 178,722 (173,729-178,722) | 587 | yes | - | 587 | 304x | 267x |

- **Below 19x, small pages:** the web form and the to-do app have full snapshots of 623 and 710 tokens. There is little to save: 485 and 604 tokens per look.
- **Below 19x, source file:** GitHub puts the whole file in one text box, and `find` returns the full line of each match. That one line is 15,917 of the 17,017 tokens in the round 1 response.
- **Answer not in the response, 2 of 10:** `find` returns 3 lines before and after each match, plus the parents. The price in the product list and the author in the discussion thread are further away than that. One snapshot of the parent element got the answer, and the saving was still 58x and 41x.
- After that snapshot of one element, the ref of the outermost element from the `find` response no longer worked ("Ref e1 not found in the current page snapshot"), in 6 of 6 runs. A new `find` makes the refs valid again.

### Common word

| page type | word | matches | snapshot | find | saving, look only | saving, whole task | answer in find? | find, first 5 matches | answer in first 5? |
|---|---|---|---|---|---|---|---|---|---|
| Small app (to-do list, 5 items) | todo | 15 | 710 | 681 | 1.0x | 1.0x | yes | 243 | no |
| Encyclopedia article | testing | 705 | 87,516 | 79,562 | 1.1x | 1.1x | yes | 571 | no |
| Search results | playwright | 66 | 11,316 | 9,109 | 1.2x | 1.2x | yes | 624 | no |
| Web form | input | 8 | 623 | 375 | 1.7x | 1.5x | no | 280 | no |
| Discussion thread | Dropbox | 32 | 35,721 | 8,020 | 4.5x | 4.4x | no | 508 | no |
| API reference | timeout | 710 | 178,722 | 34,273 | 5.2x | 5.2x | no | 669 | no |
| Source file on GitHub | timeout | 106 | 148,154 | 26,881 | 5.5x | 5.5x | yes | 16,534 | yes |
| Product list (117 items) | Lenovo | 39 | 26,508 | 4,145 | 6.4x | 6.3x | yes | 616 | no |
| Dashboard | users | 8 | 10,881 | 572 | 19x | 16x | yes | 360 | yes |
| Data grid | Seafood | 6 | 22,910 | 884 | 26x | 23x | yes | 716 | yes |

- **Below 19x, 9 of 10:** all page types except the data grid (23x). The dashboard is 19x for the look only and 16x for the whole task.
- On 3 page types the response did not hold the answer. The task needs more calls there, so the real saving is lower than the table shows.
- 705 lines of the Wikipedia article contain "testing". `find` returned 79,562 tokens; the full snapshot is 87,516.
- `maxResults: 5` cut 9 of the 10 responses to 716 tokens or fewer. The source file stayed at 16,534, because its first match is the text box with the whole file.
- The first 5 matches held the answer on 3 of 10 page types.

### The first experiment, on 0.0.88

| task | snapshot | find | saving |
|---|---|---|---|
| large-page | 37,960 | 328 | 116x |
| docs | 17,234 | 881 | 20x |

The two `find` tasks of the first experiment (0.0.85: 128x and 19x) give 116x and 20x on 0.0.88. Whole task, same steps.

## Limits

- The script knows the exact text. An agent must get it from the task or guess it.
- One page per page type. Another page of the same type can give another number.
- I chose the tasks and the common words.
- I reworded the dashboard task after the run, so that it names the "Total Users" card that the script searched for. The calls and the token counts did not change.
- The parent snapshot is the best case: one call, on the right parent.
- The tokenizer is o200k_base, not the tokenizer of any Claude model. Compare the columns, not the absolute numbers.
- The pages are public and most can change. Only the Wikipedia article and the GitHub file are pinned to a version.

## Reproduce

```bash
npm install
npx playwright install chrome   # if Chrome is not installed
npm run experiment              # about 30 seconds, writes results/
npm run report                  # tables only, from results/calls.json
```

MIT. Independent experiment; no affiliation with the Playwright team.

<!-- links:start -->
## Links

- Write-up: [Playwright MCP find vs Snapshot: 3.2x to 267x Fewer Tokens](https://garyparker.dev/blog/playwright-mcp-find-vs-full-snapshot)
- Video: [youtu.be/BeDTUkKpXOA](https://youtu.be/BeDTUkKpXOA)
- More experiments: [garyparker.dev/measured](https://garyparker.dev/measured)
- Newsletter: [garyparker.dev/newsletter](https://garyparker.dev/newsletter)
<!-- links:end -->
