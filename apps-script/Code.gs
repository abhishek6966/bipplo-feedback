/**
 * Bipplo v1.0.0 voluntary uninstall feedback -> Google Forms -> Google Sheets.
 * No Hostinger backend, Formspree, API keys, login, or email collection.
 *
 * 1) Paste this into your OWN https://script.google.com/ project.
 * 2) Run setupBipploFeedback() ONCE, accept Google permissions.
 * 3) Deploy > New deployment > Web app > Execute as me > Anyone.
 * 4) Paste the /exec URL into the public feedback site's config.js.
 *
 * IMPORTANT: the web app is publicly callable. Keep this project focused on
 * survey collection only. See SETUP-GUIDE.md for abuse/privacy precautions.
 */
const BIPPLO_REASON_LABELS = Object.freeze({
  privacy: 'Privacy or data concerns',
  unsupported_portal: "Autofill didn't support the job site I used",
  autofill_issue: "Autofill didn't work as expected",
  too_intrusive: 'The sidebar or popups appeared too often',
  job_relevance: "Jobs didn't match my preferences",
  tracker_issue: "Applications weren't tracked correctly",
  performance: 'Slow performance or technical problems',
  difficult_to_use: 'Features were difficult to use',
  no_longer_needed: 'Found a job or stopped job searching',
  other: 'Other reason'
});
const BIPPLO_REASON_TITLE = 'Reason(s) for uninstalling';
const BIPPLO_COMMENT_TITLE = 'Additional feedback';
const BIPPLO_VERSION_TITLE = 'Extension version';
const BIPPLO_SURVEY_ORIGIN = 'https://abhishek6966.github.io';

function setupBipploFeedback() {
  const properties = PropertiesService.getScriptProperties();
  const oldFormId = properties.getProperty('FORM_ID');
  if (oldFormId) {
    const existing = FormApp.openById(oldFormId);
    Logger.log('Existing form: ' + existing.getEditUrl());
    Logger.log('Existing response sheet: https://docs.google.com/spreadsheets/d/' + properties.getProperty('SHEET_ID') + '/edit');
    return;
  }
  const form = FormApp.create('Bipplo — Uninstall Feedback');
  // Google Forms now distinguishes published/unpublished state.
  if (form.supportsAdvancedResponderPermissions && form.supportsAdvancedResponderPermissions()) form.setPublished(true);
  form.setDescription('Optional feedback from users who uninstall Bipplo. No identity information is requested.');
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setLimitOneResponsePerUser(false);
  const reasons = form.addCheckboxItem().setTitle(BIPPLO_REASON_TITLE).setRequired(false);
  reasons.setChoiceValues(Object.keys(BIPPLO_REASON_LABELS).map(key => BIPPLO_REASON_LABELS[key]));
  form.addParagraphTextItem().setTitle(BIPPLO_COMMENT_TITLE).setRequired(false);
  form.addTextItem().setTitle(BIPPLO_VERSION_TITLE).setRequired(false);
  const sheet = SpreadsheetApp.create('Bipplo — Uninstall Feedback Responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());
  properties.setProperties({ FORM_ID: form.getId(), SHEET_ID: sheet.getId() });
  Logger.log('Google Form: ' + form.getEditUrl());
  Logger.log('Private Google Sheet: ' + sheet.getUrl());
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const requestId = String(p.status || '');
  // Restrict JSONP to one fixed callback name to avoid script injection.
  if (/^[a-f0-9]{32}$/.test(requestId) && p.callback === 'bipploFeedbackStatus') {
    const saved = CacheService.getScriptCache().get('bipplo_feedback_' + requestId) === 'saved';
    const data = JSON.stringify({ requestId: requestId, saved: saved });
    return ContentService.createTextOutput('window.bipploFeedbackStatus(' + data + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return HtmlService.createHtmlOutput('<p>Bipplo feedback receiver is running. Use the Bipplo uninstall page to submit feedback.</p>');
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const requestId = /^[a-f0-9]{32}$/.test(String(p.request_id || '')) ? String(p.request_id) : '';
  if (!requestId) return replyToSurvey_(false, '');
  try {
    // Reject bot traps and enforce a tight, predefined field schema.
    if (String(p.website || '').trim() !== '') return replyToSurvey_(false, requestId);
    const rawReasons = String(p.reason_codes || '').split(',').map(s => s.trim()).filter(Boolean);
    if (rawReasons.length > 10 || rawReasons.some(code => !Object.prototype.hasOwnProperty.call(BIPPLO_REASON_LABELS, code))) {
      return replyToSurvey_(false, requestId);
    }
    const codes = [...new Set(rawReasons)];
    const comment = String(p.comment || '').trim().slice(0, 1000);
    if (!codes.length && !comment) return replyToSurvey_(false, requestId);
    const version = String(p.product_version || '').replace(/[^0-9.]/g, '').slice(0, 16) || '1.0.0';
    // If the browser retries a recently saved request, do not duplicate it.
    const cache = CacheService.getScriptCache();
    const cacheKey = 'bipplo_feedback_' + requestId;
    if (cache.get(cacheKey) === 'saved') return replyToSurvey_(true, requestId);
    const formId = PropertiesService.getScriptProperties().getProperty('FORM_ID');
    if (!formId) return replyToSurvey_(false, requestId);
    const form = FormApp.openById(formId);
    if (!form.isAcceptingResponses()) return replyToSurvey_(false, requestId);
    const items = form.getItems();
    const getItem = (title) => items.find(item => item.getTitle() === title);
    const reasonItem = getItem(BIPPLO_REASON_TITLE).asCheckboxItem();
    const commentItem = getItem(BIPPLO_COMMENT_TITLE).asParagraphTextItem();
    const versionItem = getItem(BIPPLO_VERSION_TITLE).asTextItem();
    const response = form.createResponse();
    if (codes.length) response.withItemResponse(reasonItem.createResponse(codes.map(c => BIPPLO_REASON_LABELS[c])));
    if (comment) response.withItemResponse(commentItem.createResponse(comment));
    response.withItemResponse(versionItem.createResponse(version));
    response.submit();
    // The form submission succeeded. Confirmation cache is best-effort; do not
    // turn a successful submission into a failure if CacheService is unavailable.
    try { cache.put(cacheKey, 'saved', 600); }
    catch (cacheError) { console.warn('Feedback status cache failed: ' + String(cacheError)); }
    return replyToSurvey_(true, requestId);
  } catch (error) {
    console.error('Bipplo uninstall feedback not saved: ' + String(error));
    return replyToSurvey_(false, requestId);
  }
}

function replyToSurvey_(ok, requestId) {
  const payload = JSON.stringify({ kind: 'bipplo-google-form-response', requestId: requestId, ok: !!ok });
  const html = '<!doctype html><meta charset="utf-8"><script>' +
    'window.top.postMessage(' + payload + ',' + JSON.stringify(BIPPLO_SURVEY_ORIGIN) + ');' +
    '<\/script><p>Feedback received.</p>';
  // The response is intentionally framed by the public feedback website.
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
