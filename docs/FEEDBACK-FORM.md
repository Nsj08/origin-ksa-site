# Set up the feedback form

Create a free form that accepts responses without an account. In Google Forms, allow anyone with the link to respond, turn off email collection and leave “Limit to 1 response” off. Open a private browser window to confirm that the form does not ask visitors to sign in.

Add these questions. Use one bilingual form if you want the same destination on both language versions.

| Question | Field |
| --- | --- |
| Did you find what you needed? / هل وجدت ما تبحث عنه؟ | Yes or no |
| What were you looking for? / عمّ كنت تبحث؟ | Short answer |
| Contact details if you want a reply / بيانات التواصل إذا رغبت في رد | Optional short answer |

Tell respondents who reads the answers, how to request deletion and how long you keep responses. Keep the response sheet private.

1. Paste the responder URL into `feedbackFormUrl` in `site.config.json`. A Google Forms URL has the shape `https://docs.google.com/forms/d/e/FORM_ID/viewform`.
2. In Google's prefilled-link tool, type `test-search` only into “What were you looking for?” and copy the generated URL. Use the parameter name next to that value for `feedbackQueryParameter`, for example `entry.123456789` in `?usp=pp_url&entry.123456789=test-search`. Leave the parameter blank if the form provider cannot prefill an answer.
3. Run the site preview, search for a term that produces no results and read the disclosure. Click the button and verify that the search fills only the intended field. Confirm that simply typing sends no request to the form provider, and that opening the footer link starts a blank form.
