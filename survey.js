"use strict";
(() => {
  const config = window.BIPPLO_FEEDBACK_CONFIG || {};
  const endpoint = String(config.formspreeEndpoint || "");
  const configured = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(endpoint) && !endpoint.includes("REPLACE_");
  const form = document.getElementById('feedback-form');
  const submit = document.getElementById('submit');
  const status = document.getElementById('status');
  const thanks = document.getElementById('thanks');
  const checkboxList = [...form.querySelectorAll('input[name="reason"]')];
  const comment = document.getElementById('comment');
  const skip = document.getElementById('skip');
  const update = () => {
    const valid = checkboxList.some(c => c.checked) || comment.value.trim().length > 0;
    submit.disabled = !configured || !valid || submit.dataset.loading === '1';
    if (!configured) status.textContent = 'Feedback collection is not configured yet. Please visit Bipplo to share feedback.';
  };
  const showThanks = (sent) => {
    form.hidden = true;
    thanks.hidden = false;
    if (!sent) {
      thanks.querySelector('h2').textContent = 'Thanks for trying Bipplo.';
      thanks.querySelector('p').textContent = 'You can return anytime. We appreciate you giving Bipplo a try.';
    }
  };
  checkboxList.forEach(c => c.addEventListener('change', update));
  comment.addEventListener('input', update);
  skip.addEventListener('click', () => showThanks(false));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!configured || submit.disabled) return;
    if (document.getElementById('website').value.trim()) { showThanks(false); return; }
    const reasons = checkboxList.filter(c => c.checked).map(c => c.value);
    const feedback = comment.value.trim().slice(0, 1000);
    submit.dataset.loading = '1';
    submit.textContent = 'Sending…';
    update();
    status.textContent = '';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          _subject: 'Bipplo extension uninstall feedback',
          reason_codes: reasons.join(', '),
          comment: feedback,
          product_version: '1.0.0'
        })
      });
      if (!response.ok) throw new Error('Form service returned ' + response.status);
      showThanks(true);
    } catch (error) {
      status.textContent = 'Unable to send feedback right now. Please try again later.';
    } finally {
      delete submit.dataset.loading;
      submit.innerHTML = 'Send feedback <span aria-hidden="true">→</span>';
      update();
    }
  });
  update();
})();
