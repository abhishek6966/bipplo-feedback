"use strict";
(() => {
  const config = window.BIPPLO_FEEDBACK_CONFIG || {};
  const endpoint = String(config.googleAppsScriptUrl || '').trim();
  // User must use the published Apps Script /exec endpoint, not the /dev test URL.
  const configured = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint);
  const form = document.getElementById('feedback-form');
  const submit = document.getElementById('submit');
  const status = document.getElementById('status');
  const thanks = document.getElementById('thanks');
  const checkboxList = [...form.querySelectorAll('input[name="reason"]')];
  const comment = document.getElementById('comment');
  const skip = document.getElementById('skip');
  let pending = null;
  const CONFIRMATION_TIMEOUT_MS = 35000;
  const STATUS_POLL_INTERVAL_MS = 2500;
  // Google Apps Script serves cross-origin status replies as JSONP. Only the
  // server-issued, unpredictable request ID is allowed to confirm a save.
  window.bipploFeedbackStatus = (result) => {
    if (!pending || !result || result.requestId !== pending.requestId) return;
    if (result.saved === true) {
      finish();
      showThanks(true);
    }
  };
  const checkStatus = () => {
    if (!pending) return;
    const script = document.createElement('script');
    const uri = new URL(endpoint);
    uri.searchParams.set('status', pending.requestId);
    uri.searchParams.set('callback', 'bipploFeedbackStatus');
    uri.searchParams.set('_', String(Date.now()));
    script.src = uri.toString();
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.onload = () => script.remove();
    script.onerror = () => script.remove();
    document.head.appendChild(script);
    pending.scripts.push(script);
  };

  const hasFeedback = () => checkboxList.some(c => c.checked) || comment.value.trim().length > 0;
  const update = () => {
    submit.disabled = !configured || !hasFeedback() || Boolean(pending);
    if (!configured) {
      status.textContent = 'Feedback collection is not connected yet. The owner needs to add the Google Apps Script URL.';
    }
  };
  const showThanks = (sent) => {
    form.hidden = true;
    thanks.hidden = false;
    if (!sent) {
      thanks.querySelector('h2').textContent = 'Thanks for trying Bipplo.';
      thanks.querySelector('p').textContent = 'You can return anytime. We appreciate you giving Bipplo a try.';
    }
  };
  const finish = () => {
    if (!pending) return;
    clearTimeout(pending.timeout);
    clearInterval(pending.pollInterval);
    pending.scripts.forEach(script => script.remove());
    pending.iframe.remove();
    pending.form.remove();
    pending = null;
    submit.textContent = 'Send feedback →';
    update();
  };
  const isTrustedGoogleScriptOrigin = (origin) => {
    try {
      const url = new URL(origin);
      return url.protocol === 'https:' && (
        url.hostname === 'script.google.com' ||
        url.hostname === 'script.googleusercontent.com' ||
        url.hostname.endsWith('.script.googleusercontent.com')
      );
    } catch { return false; }
  };
  // The Apps Script web app responds with a postMessage acknowledgment from its
  // iframe. A successful load/HTTP redirect alone is NOT treated as success.
  window.addEventListener('message', event => {
    if (!pending || !isTrustedGoogleScriptOrigin(event.origin)) return;
    const data = event.data;
    if (!data || data.kind !== 'bipplo-google-form-response' || data.requestId !== pending.requestId) return;
    const ok = data.ok === true;
    finish();
    if (ok) showThanks(true);
    else status.textContent = 'Google reported a submission issue. Please check the feedback sheet before retrying.';
  });
  checkboxList.forEach(c => c.addEventListener('change', update));
  comment.addEventListener('input', update);
  skip.addEventListener('click', () => { finish(); showThanks(false); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!configured || pending || !hasFeedback()) return;
    if (document.getElementById('website').value.trim()) { showThanks(false); return; }
    const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
    const frame = document.createElement('iframe');
    frame.name = 'bipplo-feedback-' + requestId;
    frame.title = 'Feedback submission';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.referrerPolicy = 'no-referrer';
    frame.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    const relay = document.createElement('form');
    relay.method = 'POST';
    relay.action = endpoint;
    relay.target = frame.name;
    relay.acceptCharset = 'UTF-8';
    relay.hidden = true;
    const values = {
      request_id: requestId,
      reason_codes: checkboxList.filter(c => c.checked).map(c => c.value).join(','),
      comment: comment.value.trim().slice(0, 1000),
      product_version: '1.0.0',
      website: ''
    };
    Object.entries(values).forEach(([name, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      relay.appendChild(input);
    });
    document.body.appendChild(frame);
    document.body.appendChild(relay);
    status.textContent = 'Submitting to Google Forms…';
    submit.textContent = 'Sending…';
    pending = {
      requestId, iframe: frame, form: relay, scripts: [], pollInterval: null,
      timeout: setTimeout(() => {
        finish();
        status.textContent = 'We could not verify that Google saved your feedback. Please check the feedback sheet before retrying.';
      }, CONFIRMATION_TIMEOUT_MS)
    };
    pending.pollInterval = setInterval(checkStatus, STATUS_POLL_INTERVAL_MS);
    update();
    relay.submit(); // Regular browser POST avoids unsupported cross-origin fetch/CORS workarounds.
  });
  update();
})();
