/* Device-local public GitHub draft composer. Never posts or syncs in the background. */
(() => {
  'use strict';

  const ACTION = 'https://github.com/TechBuddysCommunity/community/issues/new';
  const PREFIX = 'techbuddys:draft:v1:';
  const LIMIT = 600;
  const pageKey = (location.pathname.split('/').filter(Boolean).pop() || 'index')
    .replace(/\.html$/i, '').toLowerCase();
  const slug = value => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const connectivity = () => window.TechBuddysConnectivity;
  const connected = () => {
    if (navigator.onLine === false) return false;
    try { return connectivity()?.isOnline?.() !== false; } catch { return true; }
  };
  const writeText = (element, content) => {
    if (element.textContent !== content) element.textContent = content;
  };
  const make = (name, cls, label = '') => {
    const element = document.createElement(name);
    element.className = cls;
    element.textContent = label;
    return element;
  };
  const readRecord = (key, max) => {
    try {
      const value = localStorage.getItem(key);
      if (value === null) return { state: 'empty', record: null };
      try {
        const record = JSON.parse(value);
        if (!record || typeof record.body !== 'string' || record.body.length > max ||
            !Number.isFinite(record.savedAt) || !Number.isFinite(new Date(record.savedAt).getTime())) {
          return { state: 'invalid', record: null };
        }
        return { state: 'saved', record };
      } catch {
        return { state: 'invalid', record: null };
      }
    } catch {
      return { state: 'unavailable', record: null };
    }
  };

  for (const form of document.querySelectorAll('.draft form')) {
    // Avoid interfering with any unrelated form or future non-public workflow.
    if (form.getAttribute('action') !== ACTION ||
        (form.getAttribute('method') || 'get').toLowerCase() !== 'get') continue;
    const input = form.elements.body;
    const title = form.elements.title;
    const review = form.querySelector('button[type=submit]');
    const copy = form.querySelector('.copytext');
    const status = form.querySelector('[role=status]');
    if (!input || !title || !review || !copy || !status || form.dataset.tbDraft) continue;
    form.dataset.tbDraft = 'active';
    form.classList.add('tb-draft');
    const baseTitle = title.defaultValue;
    const max = input.maxLength > 0 ? Math.min(input.maxLength, LIMIT) : LIMIT;
    const formKey = slug(baseTitle);
    const key = PREFIX + pageKey + ':' + formKey;
    const infoId = 'tb-draft-' + slug(pageKey) + '-' + formKey + '-info';
    let pending = false;
    let returningFromReview = false;
    let savedForReview = false;
    let hadSavedBody = false;

    const meta = make('div', 'tb-draft-meta');
    const persistence = make('p', 'tb-draft-saved', '');
    persistence.id = infoId;
    persistence.setAttribute('role', 'status');
    persistence.setAttribute('aria-live', 'polite');
    persistence.setAttribute('aria-atomic', 'true');
    const counter = make('span', 'tb-draft-count');
    meta.append(persistence, counter);
    // Place near the textarea, but outside of its label.
    (input.closest('label') || input).after(meta);
    const help = make('p', 'tb-draft-privacy',
      'Drafts stay on this device. Review sends your text to GitHub in the page address, but does not post it.');
    meta.after(help);
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), infoId].filter(Boolean).join(' '));

    let actions = form.querySelector('.draft-actions');
    if (!actions) {
      actions = make('div', 'draft-actions');
      review.before(actions);
      actions.append(review, copy);
    }
    review.classList.add('tb-review');
    copy.hidden = false;
    copy.classList.add('tb-copy');
    const clear = make('button', 'tb-discard', 'Discard draft');
    clear.type = 'button';
    actions.append(clear);
    status.classList.add('tb-draft-response');
    status.setAttribute('aria-atomic', 'true');

    const displaySaved = timestamp => {
      const when = new Date(timestamp).toLocaleString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
      });
      persistence.dataset.state = 'saved';
      writeText(persistence, 'Saved on this device at ' + when + '. Not submitted.');
    };
    const displayEmpty = () => {
      persistence.dataset.state = 'empty';
      writeText(persistence, 'No saved draft yet.');
    };
    const displayUnavailable = (message) => {
      persistence.dataset.state = 'error';
      writeText(persistence, message);
    };
    const validate = () => {
      const value = input.value;
      input.setCustomValidity(!value.trim() ? 'Write a message first.' :
        value.length > max ? 'Keep your message to ' + max + ' characters.' : '');
      return Boolean(value.trim()) && value.length <= max;
    };
    const updateCounters = () => {
      writeText(counter, input.value.length + ' / ' + max + ' characters');
      clear.disabled = !input.value && !hadSavedBody;
    };
    const updateConnection = () => {
      const online = connected();
      review.setAttribute('aria-disabled', pending || !online ? 'true' : 'false');
      review.disabled = pending;
      review.textContent = pending ? 'Checking connection…' :
        online ? 'Review on GitHub' : 'Review on GitHub (offline)';
      form.dataset.offline = online ? 'false' : 'true';
    };
    const save = () => {
      const body = input.value;
      if (body.length > max) {
        displayUnavailable('Latest edit is too long to save. Please shorten it.');
        return false;
      }
      try {
        if (!body) {
          localStorage.removeItem(key);
          hadSavedBody = false;
          displayEmpty();
        } else {
          const savedAt = Date.now();
          localStorage.setItem(key, JSON.stringify({ body, savedAt }));
          hadSavedBody = true;
          displaySaved(savedAt);
        }
        return true;
      } catch {
        displayUnavailable('Latest edit is not saved. Keep this page open or copy your text.');
        return false;
      }
    };

    const initial = readRecord(key, max);
    if (initial.state === 'saved') {
      input.value = initial.record.body;
      hadSavedBody = Boolean(input.value);
      displaySaved(initial.record.savedAt);
      if (input.value) {
        const disclosure = form.closest('details');
        if (disclosure) disclosure.open = true;
        writeText(status, 'Draft restored. Continue where you left off.');
      }
    } else if (initial.state === 'unavailable') {
      displayUnavailable('Device storage is unavailable. Drafts may not survive a reload.');
    } else if (initial.state === 'invalid') {
      hadSavedBody = true;
      displayUnavailable('The previous draft could not be restored. You can start a new one or discard it.');
    } else {
      displayEmpty();
    }
    validate();
    updateCounters();
    updateConnection();

    input.addEventListener('input', () => {
      validate();
      save();
      updateCounters();
      writeText(status, '');
    });
    copy.addEventListener('click', async () => {
      if (!validate() || !form.reportValidity()) {
        input.reportValidity();
        return;
      }
      try {
        await navigator.clipboard.writeText(input.value.trim());
        writeText(status, 'Copied. Nothing submitted.');
      } catch {
        input.focus();
        input.select();
        writeText(status, 'Text selected. Use Copy on your device.');
      }
    });
    clear.addEventListener('click', () => {
      if (!input.value && !hadSavedBody) return;
      if (!window.confirm('Discard this device-local draft?')) return;
      input.value = '';
      const removed = save();
      // If the storage operation failed, keep Discard available for retry.
      if (!removed) {
        hadSavedBody = true;
        writeText(status, 'Could not remove the saved copy. It may return on reload.');
      } else {
        writeText(status, 'Draft discarded. Nothing submitted.');
      }
      validate();
      updateCounters();
      input.focus();
    });

    // A native GET opens GitHub's editor, not the issue creation endpoint.
    // Never on input, online, install or sync events; only from an explicit review submit.
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending) return;
      if (!validate() || !form.reportValidity()) {
        input.reportValidity();
        return;
      }
      savedForReview = save(); // Preserve even if the connectivity check fails.
      if (navigator.onLine === false) {
        updateConnection();
        writeText(status, 'You’re offline. This draft has not been submitted. Reconnect to review on GitHub.');
        return;
      }

      const reviewedBody = input.value;
      pending = true;
      updateConnection();
      writeText(status, 'Checking the connection before opening GitHub…');
      let probeOk = false;
      try {
        const service = connectivity();
        probeOk = service?.check ? Boolean(await service.check()) : navigator.onLine !== false;
      } catch { probeOk = false; }
      if (!probeOk || !connected()) {
        pending = false;
        updateConnection();
        writeText(status, 'GitHub review could not be opened while offline. Your draft has not been submitted. Try again after reconnecting.');
        return;
      }
      if (input.value !== reviewedBody || !validate()) {
        pending = false;
        updateConnection();
        writeText(status, 'Draft changed during the connection check. Review it again when you’re ready.');
        return;
      }
      // A storage failure is not a permission to discard the unsaved message.
      // Ask before proceeding to the external review with no recoverable copy.
      if (!savedForReview && !window.confirm('This device could not save your latest draft. Open GitHub anyway?')) {
        pending = false;
        updateConnection();
        writeText(status, 'Review cancelled. Copy your text before leaving this page.');
        return;
      }
      // Leave the local copy available until the person chooses to discard it manually.
      title.value = baseTitle + ' — ' + input.value.trim().split('\n')[0].slice(0, 64);
      returningFromReview = true;
      writeText(status, savedForReview ? 'Opening GitHub’s review page. Your draft stays on this device.' :
        'Opening GitHub’s review page. The latest copy was not saved.');
      try {
        HTMLFormElement.prototype.submit.call(form);
      } catch {
        pending = false;
        returningFromReview = false;
        title.value = baseTitle;
        updateConnection();
        writeText(status, 'Could not open GitHub. Your draft has not been submitted; try again.');
      }
    });

    for (const event of ['online', 'offline', 'tb-connectivity-change']) {
      window.addEventListener(event, updateConnection);
    }
    window.addEventListener('pageshow', () => {
      if (returningFromReview) {
        pending = false;
        returningFromReview = false;
        title.value = baseTitle;
        writeText(status, savedForReview ? 'Draft remains on this device. You can continue editing or discard it.' :
          'The latest draft could not be saved. Keep this page open or copy your text.');
      }
      updateConnection();
    });
  }
})();
