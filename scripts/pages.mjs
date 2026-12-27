// `exact` is text that `task` contains (report.mjs checks this). `broad` is a common word on that kind of page.
// `answer` must be in a response for that response to be enough to do the task.
export const pages = [
  {
    id: 'web-form', type: 'Web form', url: 'https://www.selenium.dev/selenium/web/web-form.html', ready: 'Date picker',
    task: 'get the ref of the "Date picker" field', exact: 'Date picker', broad: 'input',
    answer: /textbox "Date picker" \[ref=\w+\]/,
  },
  {
    id: 'todo-app', type: 'Small app (to-do list, 5 items)', url: 'https://demo.playwright.dev/todomvc/', ready: 'todos',
    todos: ['Buy milk', 'Book dentist', 'Pay rent', 'Call the bank', 'Water plants'],
    task: 'get the ref of the "Book dentist" checkbox', exact: 'Book dentist', broad: 'todo',
    answer: /checkbox "Toggle Todo" \[ref=\w+\][^\n]*\n(?:(?!listitem)[^\n]*\n){0,2}[^\n]*Book dentist/,
  },
  {
    id: 'dashboard', type: 'Dashboard', url: 'https://preview.tabler.io/', ready: 'Total Users',
    task: 'read on the "Total Users" card how many users were added since last month', exact: 'Total Users', broad: 'users',
    answer: /24,635 users increased from last month/,
  },
  {
    id: 'search-results', type: 'Search results', url: 'https://en.wikipedia.org/w/index.php?search=playwright+testing&ns0=1&fulltext=1&limit=50', ready: 'Search results',
    task: 'get the ref of the "Cypress (software)" result', exact: 'Cypress (software)', broad: 'playwright',
    answer: /link "Cypress \(software\)" \[ref=\w+\]/,
  },
  {
    id: 'data-grid', type: 'Data grid', url: 'https://demos.telerik.com/kendo-ui/grid/index', ready: 'Konbu',
    task: 'read the price of Konbu', exact: 'Konbu', broad: 'Seafood',
    answer: /gridcell "Konbu"[^\n]*\n[^\n]*gridcell "\$[\d.]+"/,
  },
  {
    id: 'product-list', type: 'Product list (117 items)', url: 'https://webscraper.io/test-sites/e-commerce/allinone/computers/laptops', ready: 'ThinkPad L570',
    task: 'read the price of the ThinkPad L570', exact: 'ThinkPad L570', broad: 'Lenovo',
    answer: /heading "\$[\d.]+"[^\n]*\n(?:(?!heading "\$)[^\n]*\n)*?[^\n]*ThinkPad L570/,
  },
  {
    id: 'thread', type: 'Discussion thread', url: 'https://news.ycombinator.com/item?id=8863', ready: 'BrandonM',
    task: 'read who wrote the comment with "quite trivially"', exact: 'quite trivially', broad: 'Dropbox',
    answer: /link "BrandonM"(?:(?!link "upvote")[\s\S])*quite trivially/,
  },
  {
    id: 'article', type: 'Encyclopedia article', url: 'https://en.wikipedia.org/w/index.php?title=Software_testing&oldid=1392460570', ready: 'consists of minimal attempts',
    task: 'read what smoke testing consists of', exact: 'Smoke testing', broad: 'testing',
    answer: /consists of minimal attempts to operate the software/,
  },
  {
    id: 'source-file', type: 'Source file on GitHub', url: 'https://github.com/microsoft/playwright/blob/v1.50.0/packages/playwright-core/src/server/frames.ts', ready: 'frames.ts',
    task: 'read the parameters of retryWithProgressAndTimeouts', exact: 'retryWithProgressAndTimeouts', broad: 'timeout',
    answer: /retryWithProgressAndTimeouts<R>\(progress: Progress, timeouts: number\[\]/,
  },
  {
    id: 'api-reference', type: 'API reference', url: 'https://playwright.dev/docs/api/class-page', ready: 'dragAndDrop',
    task: 'read a usage example of page.dragAndDrop', exact: 'dragAndDrop', broad: 'timeout',
    answer: /await page\.dragAndDrop\('#source', '#target'\);/,
  },
];

// The two find tasks of poc-playwright-mcp-vs-cli, run again on this version.
export const anchors = [
  { id: 'large-page', url: 'https://the-internet.herokuapp.com/large', ready: '50.50', find: '50.50', answer: /50\.50/ },
  {
    id: 'docs', url: 'https://playwright.dev/docs/intro', ready: 'Writing tests', find: 'Writing tests',
    click: /link "Next Writing tests »" \[ref=(\w+)\]/, answer: /heading "Writing tests" \[level=1\]/,
  },
];
