# Agent browsing notes

Do AI agents need their own browser to work faster and use fewer tokens? Research and small tests, December 2026.

**Short answer:** not for the cases tested here. How the agent browses mattered more than which browser it used.

## The rule

Add this to `~/.claude/CLAUDE.md` (or your agent's instruction file):

```
## Browser tasks

If you need data from a page or several pages, use one JavaScript call that returns only the answer. Use find for single elements. Use screenshots only to check visual layout or when scripts fail. Batch actions.
```

## Test 1: script against clicking

Task: find the 3 cheapest Mystery books on the practice shop [books.toscrape.com](https://books.toscrape.com) (32 books, 2 pages), using Claude in Chrome.

| | Screenshots and clicks | One script |
|---|---|---|
| Time | 31 s | 6 s |
| Browser calls | 6 | 1 |
| Tokens (estimate) | 18,000 (11 screenshots) | under 500 |

Both gave the same answer.

## Test 2: three browsers, three tasks

All three tasks (read Hacker News, search Wikipedia, submit a dummy form on httpbin.org) passed in all three browsers. Characters returned, approximate:

| | Claude in Chrome | Claude desktop built-in browser | [agent-browser](https://github.com/vercel-labs/agent-browser) 0.45.1 |
|---|---|---|---|
| Hacker News elements | 21,000 | 11,000 (21 stories) | 17,000 |
| Wikipedia start page | 2,600 | 2,000 | 4,800 |
| Wikipedia article | 6,300 | 6,000 | 10,100 |
| Form fields | 800 | 800 | 690 |
| Form result | 1,300 | 1,300 | 1,380 |

A Hacker News screenshot cost about 1,600 tokens (28 stories visible), less than the element list at roughly 5,000. One script returning the top 5 titles gave back 183 characters.

## Limits

- One run each, on simple public pages.
- Sizes and token counts are estimates, except agent-browser output, which was measured.
- Sites that need clicks to load data will gain less from scripts.
- The other tools listed below were not installed or tested.

## Existing tools

| Approach | Examples | Catch |
|---|---|---|
| Lightweight engine without full rendering | [Lightpanda](https://github.com/lightpanda-io/browser), Obscura | Fails some things Chrome handles ([independent test](https://jacar.es/en/lightpanda-vs-obscura-headless-browser-benchmark/)) |
| Compact page text with element IDs | [agent-browser](https://agent-browser.dev), [PinchTab](https://pinchtab.com/docs/benchmark/) | Still needs model decisions between steps |
| Agent writes code, many steps per call | [Stagehand](https://www.langchain.com/blog/how-we-optimized-browser-use-for-deep-agents), [BrowserCode](https://github.com/browser-use/browsercode) | Arbitrary code needs guardrails |
| Call the site's own API | [Unbrowse](https://docs.unbrowse.ai), [ApiTap](https://www.apitap.io/), [Integuru](https://www.integuru.com) | Private APIs change; site terms may forbid it |
| Record once, replay without a model | [Stagehand caching](https://www.browserbase.com/blog/stagehand-caching), [TERX](https://github.com/ixchio/terx) | A stale cache can do the wrong action |
| The site offers tools itself | [WebMCP](https://developer.chrome.com/docs/ai/webmcp) | Trial stage |

LangChain [compared browser toolsets](https://www.langchain.com/blog/how-we-optimized-browser-use-for-deep-agents) on 100 tasks: Stagehand passed 90% at a total cost of $1.98, Playwright MCP 78% at $26.71. Stagehand's maker, Browserbase, was involved, so weigh that accordingly.
