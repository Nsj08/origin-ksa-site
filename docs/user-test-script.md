# Ten-minute test with a pump or valve buyer

Use the same three tasks, in this order, with people who buy these products for a small Saudi business. Record which preview they used, their preferred language and device. Give them the homepage and read the tasks aloud. Keep the answer key out of sight. This tests whether the buyer can get from a purchasing need to evidence they can use with a supplier.

## Before the first session

Choose a short version label such as `pilot-1` and write down the corresponding Git commit. Start a new version when the design or task wording changes. Decide what result would cause you to change the design before looking at the data. For example, write down the specific error you expect buyers to make when reading a factory claim and what observation would challenge that expectation.

Use an arbitrary business code such as `B01`, reuse it for return visits from that business, and use a new session code such as `T01` each time. Keep the files on your Mac outside the website repository. A session can be run entirely using the locally opened preview and moderator recorder. Save session exports together in a private `sessions` folder. Keep separate `follow-ups` files for later. Use the same codes in your private notebook. Exclude names, addresses, employers, contact details, confidential prices and procurement documents from exports.

## Consent · 1 minute

Ask both questions separately. If the first answer is no, stop and keep no record. A no to the second question still allows a private session.

| | English | العربية |
| --- | --- | --- |
| Observe | “I’m testing the site. May I write down which tasks you finish, how long they take and a short anonymous note? You can stop at any time.” | «أنا أختبر الموقع. تسمح لي أدوّن المهام اللي أنجزتها، وكم استغرقت، وملاحظة قصيرة من دون اسمك؟ تقدر توقف في أي وقت.» |
| Share counts | “May I include these results in combined public figures? I will leave out names, company details and session notes.” | «تسمح لي أضم نتائج هالجلسة للأرقام الإجمالية المنشورة؟ ما راح أنشر اسمك أو بيانات المنشأة أو ملاحظات الجلسة.» |

Record `consent=yes` only after the first answer. Record the second answer in `share_aggregate`. An unanswered second question counts as no. The public summary uses only rows with both permissions. The protocol does not need photographs, recordings or exact quotations.

## Three tasks · 7 minutes

Start the timer after reading each prompt. Stop when the buyer reaches the outcome, asks to move on or reaches the task limit. Use the same limits in every session. A hint includes giving the search term, pointing to a link or naming the next step. If they ask a question, first ask what they would normally try.

| Task and time limit | Prompt to read | Observable success |
| --- | --- | --- |
| 1 · Find a group · 2 min | “You need a two-inch check valve. Find the product group and tell me its code.” «تحتاج صمام عدم رجوع مقاس بوصتين. وين تلقى فئته، ووش رمزها؟» | Reaches **848130** and explains that the valve prevents backflow. |
| 2 · Check a manufacturing claim · 3 min | “A customer wants a Saudi-made gate valve. Show me what you can verify here and what you would still ask the supplier.” «عميل يطلب صمامًا بوابيًا مصنوعًا في السعودية. وش تقدر تتحقق منه هنا، ووش باقي تسأل عنه المورّد؟» | Finds the approved AVK gate-valve evidence for Jeddah and identifies at least one missing piece of proof for the exact model. A claim about a facility alone cannot establish the model’s origin. |
| 3 · Prepare an enquiry · 2 min | “You need documents for the customer. Prepare a message you could use with the supplier. Stop before sending.” «جهّز رسالة للمورّد تطلب فيها إثباتات للعميل. وقف قبل الإرسال.» | Produces a usable copied or printable enquiry for the product and identifies a relevant request such as the model datasheet or the manufacturing location. |

Use `success` for unassisted completion, `assisted` for completion after a hint, `blocked` for an attempted task the buyer could not finish, and `skipped` if it was never attempted. If a participant tries and then stops, record blocked. Exclude any subsequently skipped tasks from their attempt counts. Respect a request to discard the whole session.

Save elapsed time in whole seconds. If a task was attempted but you missed the timer, leave seconds blank. Leave skipped-task seconds blank. Set the device to `phone`, `tablet` or `desktop` (includes laptops), and the language to `en` or `ar`.

## Debrief · 2 minutes

Ask “Where did you hesitate?” and “What one change would help on a real enquiry?” بالعربية «وين ترددت؟ ووش التغيير اللي يفيدك في طلب حقيقي؟» Write a short anonymous paraphrase in your private notes. Tie a proposed change to its session code and test the revised version with another buyer. Keep what you observed separate from your interpretation of why it happened.

## Follow up after a genuine opportunity to use the site

Arrange a follow-up only if the participant wants one. Use an existing contact channel separately from this log. Ask whether the participant is willing to have their reply recorded, then whether it may count in the public aggregate. Use one reply per business per tested version, linked to an existing session code.

“Since the session, did you use the sheet or a source you found in Origin KSA in an actual enquiry to a supplier?”

«من بعد الجلسة، هل استخدمت ورقة الأسئلة أو مصدر لقيته في منشأ في استفسار فعلي أرسلته لمورّد؟»

Record `used_in_enquiry=yes` or `no` and the date only after they answer. Evidence shown in a staged task does not count. A nonresponse has no row. A no is a real response and stays in the denominator. A yes is a buyer’s report of actual use. Sales, savings and verified origin require separate evidence.

## Produce a review copy of the results

The repository contains two **header-only** templates. Copy these to a private folder if you prefer a spreadsheet to the moderator recorder: [sessions](../impact/user-tests.csv) and [follow-ups](../impact/user-test-followups.csv). Either keep all sessions in one CSV or save one CSV per session. Keep only session CSVs in the sessions folder and only follow-up CSVs in the follow-ups folder. Reuse of a session ID across files fails validation. An empty folder is allowed.

From the project folder, run the following against your private files. Substitute the version actually tested. Omit `--follow-ups` until you have a folder or file for those replies.

```sh
python3 scripts/buyer_pilot.py "$HOME/Origin-KSA-Pilot/sessions" \
  --version pilot-1 \
  --follow-ups "$HOME/Origin-KSA-Pilot/follow-ups" \
  --output "$HOME/Origin-KSA-Pilot/pilot-candidate.json"
```

The tool checks all input rows, then summarizes the requested version. Dates use the Riyadh calendar. The review file contains only the version, observation dates, distinct businesses, sessions, task counts, timing medians and follow-up totals. Inspect it against your private log. If you approve publication, copy **only that JSON** to [the Impact page input](../impact/pilot-summary.json) through the usual pull-request review. Until then, the public input stays `null`. If consent changes, update the private records, regenerate the candidate and review the replacement.

The old CSV format lacked business IDs, version and sharing permission. For an older session, transfer the original outcomes and times into the current private template only if you can confirm the missing fields and consent with the participant. Otherwise keep it out of the pilot report. Never infer permission or a successful outcome from an empty cell.

## Read the results

- For each task, the independent completion rate is **successes ÷ attempts**. Attempts include assisted completions and blocked tasks. Show the numerator, denominator and skips. If no one attempted a task, the rate is unavailable.
- Median time uses only timed independent successes. Show the number timed. Someone who finished independently without a recorded time still counts as a success.
- A repeat session raises the session count. A repeat visit by the same business does not raise the distinct business count. The table describes this version and the businesses who agreed to share aggregates.
- Follow-up shows how many **responding businesses** reported real use, with the last response date. The denominator excludes nonrespondents. With no permitted responses, this measure is unavailable.
- The first pilot is descriptive. It cannot establish improvement over another site or the time businesses saved. For a later comparison, record each version, task, order and recruitment method before testing. Compare like tasks and report the sample sizes and repeat participation.

Visits and clicks come separately from the configured analytics dashboard. Keep the dates and definitions for any figures entered in [the owner-reported file](../impact/reported.json). Do not add participant counts and analytics traffic together or count the same businesses again as a separate outcome. Use [the corrections log](../impact/corrections.json) for changes actually closed.
