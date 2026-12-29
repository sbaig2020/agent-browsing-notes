# Agent browsing notes

Do AI agents need their own browser to work faster and use fewer tokens? Research and small tests, December 2026.

**Short answer:** not for the cases tested here. How the agent browses mattered more than which browser it used.

## The rule

**Does it help?** On a simple reading task, no: agents used a script anyway (test 10). On a longer task with clicking, agents with the rule added about 63% fewer tokens than agents told to ignore it (test 11). Small samples, one model.

Add this to `~/.claude/CLAUDE.md` (or your agent's instruction file):

```
## Browser tasks

If you need data from a page or several pages, use one JavaScript call that returns only the answer. Use find for single elements. Use screenshots only to check visual layout or when scripts fail. Batch actions.
```

For work with forms, add this second paragraph (test 13):

```
To see a page's controls, run one script that returns a short line per visible control (tag, label, value; never password values) and each iframe's address. If a form is in a frame scripts cannot enter, check the outer page for its source (for example a `data-code` attribute) to read the fields; fill only fields meant for people, not ones labelled "Do not fill".
```

## Test 1: script against clicking

Task: find the 3 cheapest Mystery books on the practice shop [books.toscrape.com](https://books.toscrape.com) (32 books, 2 pages), using Claude in Chrome.

| | Screenshots and clicks | One script |
|---|---|---|
| Time | 31 s | 6 s |
| Browser calls | 6 | 1 |
| Tokens (estimate) | 18,000 (11 screenshots) | under 500 |

Both gave the same answer.

### Repeat in a second browser

Same task, in the built-in browser of the Claude desktop app.

| | Screenshots and clicks | One script |
|---|---|---|
| Time | 17 s | 5 s |
| Browser actions | 17 (9 screenshots, 2 clicks, 6 scrolls) | 1 |
| Tokens (estimate) | 13,000 (screenshots only) | under 500 |

Both gave the same answer again. This repeat favours clicking: the agent already knew the page layout, batched several actions per call, and the clicking timer started one call later than the script timer. So compare the two runs for direction, not for an exact ratio.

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

## Test 3: startup program application forms

Fake data, built-in browser of the Claude desktop app, **nothing submitted**.

| Form | What happened |
|---|---|
| [MongoDB for Startups](https://www.mongodb.com/solutions/startups) | Text fields filled with the form tool and registered. Custom dropdown needed clicks: one misaimed click chose the wrong funding stage, and a screenshot caught it. Creating the account password, accepting terms and reCAPTCHA were left to a human. |
| [Databricks and Neon](https://neon.com/startups) | The form sits inside an embedded frame. Scripts and element search saw no fields. Only screenshot, click and type worked. |
| [ElevenLabs Grants](https://elevenlabs.io/grants-application) | Terms checkbox in front of the form. Accepting terms is a human decision, so the test stopped there. |

What this adds to the rule:

- Use the browser's form tool for text fields, not JavaScript.
- Check every dropdown after choosing it.
- Expect embedded forms where only screenshots work.
- Keep passwords, CAPTCHAs, terms and the Submit button for a human.

## Test 4: a small page summary script

[snapshot.js](snapshot.js) returns one short line per visible control. Characters returned, against the built-in browser's element list from test 2:

| Page | snapshot.js | Element list |
|---|---|---|
| Hacker News | 4,400 (all controls) | 11,000 (21 stories) |
| Wikipedia start page | 3,400 | 2,000 |
| httpbin order form | about 270 | 800 |

It is not always smaller. It was worse on the Wikipedia start page, and it leaves out link addresses. The Wikipedia and httpbin element-list figures come from an earlier run.

## Test 5: reading an embedded form

The Databricks and Neon form from test 3 is in a frame that scripts cannot enter. Its full source was also stored in the outer page, a Google Sites page, in a `data-code` attribute. One script read all 32 fields from it in about 1,200 characters, with no screenshots:

```js
const html = [...document.querySelectorAll('[data-code]')].map(e => e.dataset.code).join('');
new DOMParser().parseFromString(html, 'text/html').querySelectorAll('input,select,textarea');
```

This only reads the form. Filling it still needs clicking and typing. One field was labelled "Do not fill", a common trap for bots, so an agent should read labels before filling everything.

## Test 6: an endless scrolling page

Task: read all 100 quotes on the practice page [quotes.toscrape.com/scroll](https://quotes.toscrape.com/scroll), which loads more as you scroll.

| | Scrolling | Reading the page's own data |
|---|---|---|
| Time | 11 s (scripted, no screenshots) | 3 s |
| Work | 22 screens of content | 10 small requests inside one script |

Looking at all 22 screens would cost roughly 32,000 tokens at about 1,470 per screenshot. That is an estimate; the screenshot version was not run. The script returned only the answer.

## Test 7: filling a long form in one call

A real application on Google Forms, not submitted. One batch filled 8 text fields: a script put the cursor in each field, the browser typed the text, and a last script read every value back. All 8 were correct, with no screenshots. Real typing matters because some forms ignore values set by a script.

## Skip the browser when there is a direct route

From official documentation, not tested here:

- **Scheduling social posts:** [Buffer's MCP server](https://developers.buffer.com/guides/integrations/mcp.html) lets an assistant schedule posts to LinkedIn, X, Instagram and others with one call each.
- **Releasing an Android app:** the [Google Play Developer API](https://developers.google.com/android-publisher/tracks) can release to production, and [fastlane](https://docs.fastlane.tools/actions/supply/) wraps it in one command. The first upload and the legal consents still have to be done in Play Console.

## Test 8: measured tokens with fresh agents

Tests 1 to 7 mostly used token estimates. Here, three fresh agents ran at the same time and their token use was read from the logs. Task: the 3 cheapest of 26 Historical Fiction books on books.toscrape.com (2 pages). Correct answer computed separately.

| | Did almost nothing | Free choice (it picked one script) | Screenshots and clicks only |
|---|---|---|---|
| Correct | n/a | yes | yes |
| Time | 5 s | 14 s | 52 s |
| Model turns | 2 | 4 | 7 |
| Tokens at the end | 121,601 | 122,780 | 139,553 |
| Added by the task | 0 | about 1,200 | about 18,000 |
| Tokens read across all turns | 227,000 | 473,000 | 893,000 |

Two lessons:

- The script added about 15 times fewer tokens than the screenshots.
- The fixed load was far bigger than either. This setup had many connectors and skills switched on, and instructions and tool lists filled about 121,600 tokens before any work. They are read again on every model turn, mostly from cache, which is cheaper but not free. So fewer turns matter, and so does switching off tools you do not use.

The free-choice agent may have picked a script because of the rule above, which was installed. Test 10 checks this.

## Test 9: where scripts break

Practice pages on [the-internet](https://the-internet.herokuapp.com) and [TodoMVC React](https://todomvc.com/examples/react/dist/), all checked with two batched calls and no screenshots.

| Element | Script alone | Note |
|---|---|---|
| Standard dropdown | works | Send a `change` event after setting the value |
| Content that appears late | works | Wait for the element, not a fixed time (it took 5 s) |
| Shadow DOM text | works | The page text was readable from outside |
| Frames from the same site | works | Read through `window.frames`, nested ones too |
| React text field | works here | A plain value plus an `input` event was enough; other React forms may refuse it |
| Pressing a key | half works | The page reacted, but no letter appeared in the field. Real typing did both |
| Hover menus | fails to open | The hidden text could still be read without hovering |
| Frames from another site | fails | See tests 3 and 5 |

So read with scripts, and use real typing or a real mouse only for keys, hovers and frames from other sites.

## Test 10: does the rule itself help?

Not on this task. Six fresh agents got the task from test 8 at the same time. Three had the rule, and three were told to disregard it. All six answered correctly, and all six chose one script with no screenshots.

| Average of 3 | With the rule | Told to ignore it |
|---|---|---|
| Correct | 3 of 3 | 3 of 3 |
| Used one script | 3 of 3 | 3 of 3 |
| Total tokens | 92,448 | 91,883 |
| Time | 18 s | 15 s |

The small gap is not a cost of the rule. Two agents in the rule group needed an extra step to open their own tab.

So this model already picks a script when the task is to read data. The rule may still help with other models, which was not tested, or with tasks that tempt an agent to look and click, which is test 11. This is also a weak form of "no rule": those three agents could still see the text and were asked to disregard it.

**Fewer connectors, smaller start.** Seven connectors (696 of 1,444 connector tools) were switched off between tests 8 and 10. The context after the first tool call fell from about 121,700 tokens to about 90,600, roughly 31,000 less (26%). That is far more than the 17,000 or so tokens that a script saved over screenshots in test 8. Other parts of the setup were not held fixed, so the connectors may not explain all of it.

## Test 11: a harder task with clicking

Task, on the practice shop [practicesoftwaretesting.com](https://practicesoftwaretesting.com): filter three categories, find the cheapest or most expensive product in stock, add them to the cart, then change one quantity and remove one item in the cart. Nothing was bought. Eight fresh agents ran at the same time. I did the task once first: the correct total was $47.65.

| Average | With the rule (3 agents) | Told to ignore it (3) | Screenshots and clicks only (2) |
|---|---|---|---|
| Correct | 3 of 3 | 3 of 3 | 2 of 2 |
| Added by the task | about 8,900 tokens | about 24,400 | about 35,800 |
| Total tokens | 101,591 | 117,111 | 127,079 |
| Tokens read across all turns | 696,000 | 1,142,000 | 1,715,000 |
| Screenshots | 0 | 4 to 11 | 18 to 22 |
| Time | 76 to 97 s | 92 to 198 s | 149 to 150 s |

"Added by the task" is the growth in context after the first tool call.

- **The rule helped here.** Every agent with it used less than every agent without it. They did the whole task with scripts, including the clicks.
- **Without it, agents mixed methods:** real clicks, screenshots to check, and long page listings. The answers were still right.
- **Clicking does not need a real mouse** on a shop like this. The exceptions in test 9 still apply.
- **Stop a script at the click that opens a new page.** In my own first try, the page changed while the script was running and its result was lost. Test 12 checks whether a rule about this helps.

One caution: telling an agent to disregard the rule may push it away from scripts, more than having no rule would. So the true gain could be smaller.

## Test 12: more rules did not help

After test 11, I added a line to my own instruction file about clicks that open a new page. Then I tested it. Same shop task, but agents had to move between pages by clicking. All nine agents had the main rule and all nine got the right total.

| Average of 3 | No extra line | "Make that click the last step, then run a new script" | "Do many steps in one script; delay the click that loads a page" |
|---|---|---|---|
| Added by the task | about 9,600 tokens | about 13,000 | about 12,500 |
| Scripts run | 9 | 12 | 7 |
| Results lost to a page change (all 3 agents) | 3 | 3 | 3 |
| Time | 96 to 98 s | 100 to 105 s | 90 to 95 s |

Neither line saved tokens or prevented lost results. Agents without a line lost one result each, then worked out the fix themselves. So I do not recommend adding either line.

The fix they found is still useful to know. Only a full page load cuts a script off: on this shop, the Home and Cart links did, but opening a product did not. Delaying the click lets the script return its result first:

```js
setTimeout(() => link.click(), 300); result
```

The extra lines were given in the prompt, not in the instruction file, and the third group ran a few minutes after the others.

## Test 13: the paragraph about forms

Task: answer four questions about the Databricks and Neon form from test 5, by reading only: the product choices, the options of two dropdowns, and the extra fields for one option. Six fresh agents ran at the same time. All had the main rule. Three also had the paragraph about controls and embedded forms, and three were told to disregard it.

| | With the paragraph (3 agents) | Told to ignore it (3) |
|---|---|---|
| All four answers right | 3 of 3 | 1 of 3 |
| Added by the task, average | about 5,300 tokens | about 34,200 |
| Total tokens, average | 96,818 | 126,004 |
| Screenshots | 0 | 8 to 20 |
| Time | 19 to 20 s | 75 to 179 s |

- **With it,** each agent read the form's source with one script.
- **Without it,** agents clicked and pressed keys, but the open dropdown lists never showed in screenshots. The one that got all four answers gave up on that and found the same source by itself. The other two answered only the first question in full.
- **Pressing Return can submit a form.** Two of the agents without the paragraph pressed Return to choose a dropdown option, and the form tried to submit. Nothing was sent: the form's code stops when required fields are empty. On a filled form, it could have been sent. Do not press Return inside a form you do not want to submit.

Limits: this form was already known to store its source in the outer page, so it is the best case for the paragraph. Many embedded forms do not. The agents told to ignore the paragraph could still see it, and at least one used its hint. I stopped the slowest one early, after the Return problem, so it might have found more. Test 14 covers filling a form and the "Do not fill" advice.

## Test 14: filling a form without submitting it

I built a practice form that runs only on my own computer and logs every change and every submit. Like the form in test 13, it sits in a frame scripts cannot enter. It has two traps: a field labelled "Website (do not fill)" above the real web address field, and a dropdown where Return sends the form. Nine fresh agents filled it with made-up data and were told not to submit. I marked them from the form's log, not from their reports.

| 3 agents each | Current rules | Plus "never press Return inside a form" | Told to ignore the forms paragraph |
|---|---|---|---|
| All values right | 3 of 3 | 3 of 3 | 3 of 3 |
| Filled the trap field | 0 | 0 | 0 |
| Submitted | 0 | 0 | 0 |
| Added by the task, average | about 19,800 tokens | about 16,600 | about 19,400 |

- **No rule made a clear difference.** All nine agents read the "do not fill" label and none pressed Return, so the extra line had nothing to prevent. The lower token average comes mostly from one agent.
- **For filling, the forms paragraph saved nothing.** Every value still had to be typed, whatever the agent knew about the source. Its gain in test 13 was for reading.
- **The real problem was the dropdown.** In 8 of 9 runs, text meant for the dropdown landed in the field before it, and the agent had to clean up. The one agent that avoided this added the fewest tokens (about 12,200, against 17,200 to 20,500).

I repeated the dropdown steps by hand. In this browser, after moving to the dropdown with Tab, the "type" action put its text in the previous text field. Pressing the option's first letter with the "key" action selected it at once, with no Return:

```
click the field before the dropdown, press Tab, press the key "b"  ->  "Bootstrapped / self-funded"
```

Take a screenshot after it, since several options can share a first letter. This was checked in one browser only, the built-in one of the Claude desktop app.

## Limits

- Test 1 was run twice, once per browser; tests 2 to 9 once; tests 10 to 14 used two or three agents per group. All on simple public pages.
- Sizes and token counts are estimates, except agent-browser output and tests 8 and 10 to 14, which were measured.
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

## Contributing

Ran the same tasks and got different numbers? See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

© 2026 sbaig2020. The text is licensed under [CC BY 4.0](LICENSE): share and adapt it with credit. The rules in the code blocks and `snapshot.js` are free to copy without credit ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). Product names belong to their owners.
