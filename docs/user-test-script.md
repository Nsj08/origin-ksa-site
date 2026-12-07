# Ten-minute buyer test

Use the preview on a phone when possible. Ask a person who buys pumps or valves for a small Saudi business to work in their preferred site language. Give them one neutral starting link. Read the buyer scenario aloud or hand it to them, and avoid pointing out a result or supplying search terms unless they ask. Record a task as assisted if you gave a clue.

## Consent and setup · 1 minute

Read this to the participant. “I’m testing this website. It does not evaluate your work. You can stop whenever you want. I’ll write down anonymous task outcomes and the time spent. Please keep company names, names of people, confidential prices and documents out of the session. Is it okay to continue?”

إذا كانت الجلسة بالعربية، قل للمشارك «أختبر الموقع نفسه، ولا أقيّم أداءك. يمكنك إيقاف التجربة في أي وقت. سأدوّن نتيجة كل مهمة والوقت المستغرق دون تسجيل اسمك. فضلاً، لا تذكر أسماء أشخاص أو شركات، ولا تشارك أسعارًا أو وثائق سرية. هل يناسبك أن نبدأ؟»

## Three tasks · 7 minutes

1. **Find a product group.** “You need a two-inch check valve. Find the most relevant group and tell me the code.” Success is reaching 848130 and explaining why the group fits. Observe their first search, reformulations, first click and whether the size distracted them.
2. **Find local manufacturing evidence.** “A customer wants a locally made gate valve. Show me what evidence the site gives you and what you still need to ask a supplier.” Success is opening the approved maker evidence for a gate valve without treating the listing as approval of the buyer’s exact model. Observe how they verify the facility and model.
3. **Prepare a supplier question.** “Draft a short message asking a supplier for the evidence you need.” Success is getting a usable printed or copied question sheet and stating at least one relevant request, such as a datasheet or factory location. Let them stop before sending anything.

## Debrief and log · 2 minutes

Ask “Where did you expect to find the answer?” and “What would you change first?” Capture an anonymous paraphrase unless the participant separately agrees to an exact quote. Do not take screenshots, record audio or collect personal data by default.

Use [the session log](../impact/user-tests.csv) with an arbitrary ID like `T01`, date, locale, device category, `success`, `assisted`, `blocked` or `skipped` for each task, and time in seconds from reading the task to the outcome. Include only de-identified observations in the notes field. Keep any identifiable source material outside Git and outside the website. When reporting business totals, count each participating business once.

## Updating the Impact page

- In [site configuration](../site.config.json), set `analytics.provider` to `goatcounter` and paste only your verified account code into `analytics.id`. Leave the ID empty to keep it off.
- In [reported figures](../impact/reported.json), replace a `null` only when you have a confirmed figure. Use an object with `"value"` as a non-negative integer and `"date"` as a YYYY-MM-DD reporting date. Record comparable dashboard periods and keep your notes separately. A real zero is recorded explicitly as an object.
- In [the corrections log](../impact/corrections.json), add a neutral `id` and ISO `closedAt` date for each closed correction. An empty log publishes no closure figure.
- In the dashboard, record the aggregate visit figure and the `maker-source` event count. A page view or event is an estimate and may be absent if the browser blocks the counting pixel. Search events count explicit submissions or chosen results, and never count individual keystrokes. [GoatCounter tracking pixel](https://www.goatcounter.com/help/pixel)
