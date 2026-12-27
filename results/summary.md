# Results

@playwright/mcp 0.0.88, 2026-12-27, 3 rounds, medians (min-max where rounds differ). Tokens: gpt-tokenizer (o200k_base), responses only.

## Find with the exact text against a full snapshot

"Find path" is the find response, plus one snapshot of the parent element where the find response did not hold the answer. "Whole task" adds the navigate response to both sides.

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

## Find with a common word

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

## The source file

The `textbox "file content"` line in the find response: 15,917 of 17,017 tokens.

## The two find tasks of poc-playwright-mcp-vs-cli on 0.0.88

| task | snapshot | find | saving |
|---|---|---|---|
| large-page | 37,960 | 328 | 116x |
| docs | 17,234 | 881 | 20x |
