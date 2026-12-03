# Bipplo uninstall feedback — confirmation fix

## Changes
- The original hidden-form POST and Google Forms response storage remain intact.
- An additional server-confirmed status channel checks whether `FormResponse.submit()` completed, via an Apps Script `doGet` JSONP endpoint and temporary script cache.
- The website polls for up to 35 seconds rather than relying exclusively on `postMessage` from a framed Apps Script page.
- Status requests return only `requestId` and `saved` (no survey answers).
- A confirmed save triggers the existing thank-you screen; otherwise the page clearly says the submission is unverified.
- Recently confirmed requests are recognized by their request ID, reducing duplicate saves on repeated posts with the same ID.

## Required deployment steps
1. Open your existing Apps Script project. Replace `Code.gs` with `apps-script/Code.gs` and save.
2. **Deploy > Manage deployments > Edit > Version: New version > Deploy.** Updating source alone does not update an existing `/exec` deployment.
3. Keep the existing `/exec` URL in `website/config.js`. If you create a different deployment URL, update `config.js`.
4. Publish the updated `website/survey.js` (and the other website files if this site is not already installed) to your GitHub Pages feedback repository.
5. Test an actual feedback entry. Confirm that the Google Form has a response AND the sheet contains it. The website should display thanks after either the existing Google-origin acknowledgment or the new saved-status check.

## Diagnostics
- If `config.js` still contains `REPLACE_WITH_YOUR_DEPLOYED_APPS_SCRIPT_EXEC_URL`, submission is disabled. Insert your real URL.
- The public Apps Script deployment must run as the script owner and be accessible to Anyone.
- In Chrome Network, expect a POST to `script.google.com` and GET calls with `status=...&callback=bipploFeedbackStatus`. A saved record should produce `saved:true` on one of the GET requests.
- Google Apps Script `ContentService` may redirect JSONP responses to `script.googleusercontent.com`; this is expected.
- The status cache is temporary (10 minutes). Lack of a status confirmation is NOT definitive proof the response failed; check Google Forms/Sheets before resubmitting.
- No live Google endpoint or Google Sheet credentials were provided, so end-to-end delivery cannot be verified locally.

## Note
The iframe acknowledgment mechanism is preserved as a first path. The status polling adds a second path for iframe framing, sandbox, origin, or message-delivery problems. Some web protections can also block JSONP, so testing in the live hosting environment is essential.
