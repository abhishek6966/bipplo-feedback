# Bipplo v1.0.0 — Free uninstall feedback using Google Forms + Google Sheets

No Formspree or Hostinger. The user sees your existing Bipplo-branded survey hosted by GitHub Pages. A tiny **Google Apps Script** web app receives each optional submission and writes it into a **Google Form**, which automatically stores the response in **Google Sheets**.

## A. Create your Google Form and spreadsheet automatically (owner-only)

1. Sign in to the Google account that should own the private survey responses.
2. Visit https://script.google.com and choose **New project**. Name it `Bipplo Uninstall Feedback`.
3. Replace the editor's code with the contents of **`apps-script/Code.gs`** in this kit; save.
4. In the function selector, choose **`setupBipploFeedback`** and click **Run**. Authorize the permissions for your account (Forms and Sheets). This script automatically creates a form named `Bipplo — Uninstall Feedback` and a spreadsheet named `Bipplo — Uninstall Feedback Responses`. It disables email collection.
5. Open **Execution log**. Follow the **Google Form** and **Private Google Sheet** links printed there. **Do not make the response sheet public.**
6. If necessary, open the Google Form editor and ensure it is **Published** and **Accepting responses**. For forms that support publication, the setup script calls `setPublished(true)` automatically.

The script is idempotent: running `setupBipploFeedback` a second time reuses your existing form and sheet rather than creating duplicates. Do not rename the three form questions manually; the receiver matches their titles.

## B. Deploy the small Google Apps Script receiver

1. From the Apps Script project, choose **Deploy → New deployment → Select type: Web app**.
2. Choose **Execute as: Me** (the owner). Under **Who has access**, select **Anyone** (not `Only myself`). Google Workspace managed accounts may restrict public deployments.
3. Click **Deploy** and authorize if prompted.
4. Copy the deployed **Web app URL** ending in `/exec`, usually `https://script.google.com/macros/s/AKfycb.../exec`.
5. Visit that `/exec` URL in a browser. You should see the receiver status message. This is NOT the end-user uninstall page.

**Do not** paste the Form ID, spreadsheet ID, OAuth tokens, or passwords into the public GitHub Pages website. The Apps Script keeps Forms/Sheets IDs in private script properties. The `/exec` URL itself is a publicly accessible submission endpoint and does not contain a secret.

## C. Update your existing Bipplo feedback website (GitHub Pages)

1. Open **`website/config.js`** and replace the placeholder value of `googleAppsScriptUrl` with the exact `/exec` URL from Step B.
2. Create or use your **separate public** GitHub repository named `bipplo-feedback`. Keep your main Bipplo source repository PRIVATE.
3. Upload only the contents of **`website/`** into the public repository ROOT: `index.html`, `style.css`, `survey.js`, `config.js`, `assets/`, and `.nojekyll`.
4. In GitHub repository → **Settings → Pages**, choose **Deploy from branch → main → /(root)**, then save.
5. Your planned survey URL is `https://abhishek6966.github.io/bipplo-feedback/`. This is the URL currently registered inside the v1.0.0 extension. If you choose a different repository, domain, or username, **the extension's uninstall URL must be updated and its ZIP repackaged**, AND the `BIPPLO_SURVEY_ORIGIN` constant in Apps Script must match your new site origin (scheme plus hostname).

## D. Run a real end-to-end test

1. Open the survey URL from Step C in a new private browsing window. Ensure the feedback button is enabled only after selecting a reason or entering a comment.
2. Check two reasons, enter `Bipplo Google Forms test`, and click **Send feedback**.
3. You should see the thank-you screen ONLY after the Google Apps Script receiver acknowledges a saved response. If no confirmation arrives, the website shows a retry message.
4. Open your private Google Form → **Responses**. Verify the entry appears. Then open the linked Google Sheet and verify a new timestamped row with the two reasons, comment, and v1.0.0 version.
5. Test the **No thanks** button (it must NOT add a response).
6. Test in Chrome by installing the unpacked v1.0.0 extension in a test Chrome profile and removing it. Chrome should open the GitHub Pages feedback page where supported. The user may close it without responding.
7. Ensure the public privacy policy mentions that voluntary uninstall-feedback submissions are processed by Google Forms/Apps Script and saved to a private Google Sheet, and that no account name, résumé, application fields, browsing history, or installed-extension ID is sent with the survey.

## Security and operation

- The Google Apps Script web app is **public** because people who uninstall must be able to submit without signing in. That means it can be spammed. It enforces a known reason list, a 1,000-character comment cap, and a honeypot check; these safeguards **do not provide strong rate limiting or bot protection**.
- Google Apps Script, Google Forms, and Google Sheets have usage quotas and availability limits; check Google's current quotas as your audience grows.
- Submission data is stored by **Google**, not Hostinger or Formspree. Google may process standard request metadata; don't claim complete anonymity from the service provider.
- The public GitHub repository must contain only website files. Keep `apps-script/Code.gs`, your full extension source, Google Sheet, and user responses PRIVATE.
- The Google Forms receiver uses an official Apps Script `doPost` and `FormResponse.submit()` API. It does NOT depend on the undocumented Google Forms `formResponse` endpoint.
- The website sends via a normal cross-origin browser form POST to avoid `fetch()` CORS issues. It waits for a verified Google-origin acknowledgment; an iframe load alone does not guarantee that a response was saved. Browser security extensions or Google account restrictions may interfere and require testing in your deployment.
- No modification to Bipplo's version number, subscription configuration, or current extension package is required when only `website/` is updated at the same public URL.

## Official references

- Google Apps Script Web apps: https://developers.google.com/apps-script/guides/web
- Google Forms FormResponse.submit: https://developers.google.com/apps-script/reference/forms/form-response
- Google Forms response destination in Google Sheets: https://support.google.com/docs/answer/2917686
- Google Forms publish state: https://developers.google.com/apps-script/reference/forms/form#setPublished(Boolean)
