/** Interactive components: FAQ accordion, work filters, custom select, enquiry form. */
import { qs, qsa, reduceMotion } from './core.js';

const refresh = (ScrollTrigger) => {
  clearTimeout(refresh.t);
  refresh.t = setTimeout(() => ScrollTrigger.refresh(), 120);
};

export function initFaq(ScrollTrigger) {
  qsa('[data-faq]').forEach((d) => {
    const summary = qs('summary', d);
    const body = qs('.faq__a', d);
    summary.addEventListener('click', (e) => {
      if (reduceMotion() || !body.animate) { refresh(ScrollTrigger); return; }
      e.preventDefault();
      if (d.open) {
        const a = body.animate([{ height: `${body.offsetHeight}px` }, { height: '0px' }], { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' });
        a.onfinish = () => { d.open = false; refresh(ScrollTrigger); };
      } else {
        d.open = true;
        const h = body.offsetHeight;
        body.animate([{ height: '0px' }, { height: `${h}px` }], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' })
          .onfinish = () => refresh(ScrollTrigger);
      }
    });
  });
}

/**
 * Our Work filters. Cards stay in their groups (AI, Non-fiction, Brand films, Archive); a filter hides
 * cards outside it and any group left empty. The AI Studio panel shows under All and AI only.
 * The choice is kept in the URL (?filter=ai) so the home page's AI Studio tile can link straight to it.
 */
export function initFilters(ScrollTrigger) {
  const bar = qs('[data-filters]');
  const grid = qs('[data-work-grid]');
  if (!bar || !grid) return;
  const buttons = qsa('[data-filter]', bar);
  const groups = qsa('[data-wgroup]', grid);
  const aiPanel = qs('[data-ai-panel]');
  const keys = new Set(buttons.map((b) => b.dataset.filter));

  const apply = (wanted, { updateUrl = true } = {}) => {
    const key = keys.has(wanted) ? wanted : 'all';
    buttons.forEach((b) => {
      const on = b.dataset.filter === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    groups.forEach((g) => {
      let shown = 0;
      qsa('.fcard', g).forEach((c) => {
        const show = key === 'all' || c.dataset.cats.split(' ').includes(key);
        c.classList.toggle('is-hidden', !show);
        if (show) {
          shown += 1;
          c.classList.add('is-in');
        }
      });
      g.hidden = shown === 0;
      const count = qs('[data-wgroup-count]', g);
      if (count) count.textContent = String(shown);
    });
    if (aiPanel) aiPanel.hidden = !(key === 'ai' || key === 'all');
    if (updateUrl) {
      const url = new URL(location.href);
      if (key === 'all') url.searchParams.delete('filter');
      else url.searchParams.set('filter', key);
      history.replaceState(null, '', url);
    }
    refresh(ScrollTrigger);
  };

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (btn) apply(btn.dataset.filter);
  });
  apply(new URLSearchParams(location.search).get('filter') || 'all', { updateUrl: false });
}

/** Accessible custom listbox that matches the site theme (native popups can't be styled). */
export function initSelect() {
  qsa('[data-select]').forEach((root) => {
    const btn = qs('[data-select-btn]', root);
    const list = qs('[data-select-list]', root);
    const input = qs('[data-select-input]', root);
    const valueEl = qs('[data-select-value]', root);
    const placeholder = valueEl.textContent;
    const opts = qsa('[role="option"]', list);
    let active = -1;

    const setActive = (i) => {
      active = (i + opts.length) % opts.length;
      opts.forEach((o, n) => o.classList.toggle('is-active', n === active));
      list.setAttribute('aria-activedescendant', opts[active].id);
      opts[active].scrollIntoView({ block: 'nearest' });
    };
    const open = () => {
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      const sel = opts.findIndex((o) => o.getAttribute('aria-selected') === 'true');
      setActive(sel >= 0 ? sel : 0);
      list.focus({ preventScroll: true });
    };
    const close = (focusBtn = true) => {
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (focusBtn) btn.focus({ preventScroll: true });
    };
    const choose = (i) => {
      opts.forEach((o, n) => o.setAttribute('aria-selected', String(n === i)));
      input.value = opts[i].dataset.value;
      valueEl.textContent = opts[i].textContent.replace('✓', '').trim();
      valueEl.classList.remove('is-placeholder');
      close();
    };

    btn.addEventListener('click', () => (list.hidden ? open() : close()));
    btn.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
    });
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(opts.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') close(false);
    });
    opts.forEach((o, i) => {
      o.addEventListener('click', () => choose(i));
      o.addEventListener('mousemove', () => { if (active !== i) setActive(i); });
    });
    document.addEventListener('pointerdown', (e) => { if (!root.contains(e.target) && !list.hidden) close(false); });
    root.closest('form')?.addEventListener('reset', () => {
      input.value = '';
      valueEl.textContent = placeholder;
      valueEl.classList.add('is-placeholder');
      opts.forEach((o) => o.setAttribute('aria-selected', 'false'));
    });
  });
}

const RULES = {
  name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your name.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'),
  phone: (v) => (!v.trim() || (/^[0-9+()\-\s]{7,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7) ? '' : 'Please enter a valid phone number.'),
  message: (v) => (v.trim().length >= 10 ? '' : 'Tell us a little about the story (at least 10 characters).'),
};

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The label the visitor saw next to the option they picked. */
const makingLabel = (form) => qs('input[name="making"]:checked', form)?.closest('label')?.textContent.trim() || '-';

function mailtoFallback(data, to, making) {
  const body = [
    `Name: ${data.name}`, `Company: ${data.company || '-'}`, `Email: ${data.email}`, `Phone: ${data.phone || '-'}`,
    `Making: ${making}`, `Timeline: ${data.timeline || '-'}`, '', data.message,
  ].join('\n');
  return `mailto:${to}?${data._cc ? `cc=${data._cc}&` : ''}subject=${encodeURIComponent('A story to tell: enquiry from the website')}&body=${encodeURIComponent(body)}`;
}

/** The form service. In dev a local stand-in answers, so testing never emails the client. */
const enquiryEndpoint = (form) => (import.meta.env.DEV ? '/api/dev-enquiry' : form.dataset.endpoint);

/** What lands in the inbox: readable labels, the visitor's address as reply-to, and a subject that names them. */
const enquiryPayload = (data, making) => {
  return {
    Name: data.name, Company: data.company || '-', email: data.email, Phone: data.phone || '-',
    Making: making, Timeline: data.timeline || '-', Message: data.message,
    _subject: `New enquiry: ${data.name}${data.company ? `, ${data.company}` : ''} (${making})`,
    _replyto: data.email, _cc: data._cc, _template: data._template, _honey: data._honey,
  };
};

export function initForm() {
  const form = qs('[data-form]');
  if (!form) return;
  const status = qs('[data-form-status]', form);
  const submit = qs('[data-submit]', form);
  const choice = qs('[data-choice]', form);

  const validateField = (input) => {
    const rule = RULES[input.name];
    if (!rule) return true;
    const msg = rule(input.value);
    const field = input.closest('.field');
    field.classList.toggle('is-invalid', !!msg);
    qs('.field__err', field).textContent = msg;
    input.setAttribute('aria-invalid', String(!!msg));
    return !msg;
  };
  const validateChoice = () => {
    if (!choice) return true;
    const ok = !!qs('input:checked', choice);
    choice.classList.toggle('is-invalid', !ok);
    qs('.field__err', choice).textContent = ok ? '' : 'Please choose what you are making.';
    return ok;
  };

  qsa('input, textarea', form).forEach((el) => {
    if (el.type === 'radio') { el.addEventListener('change', validateChoice); return; }
    el.addEventListener('blur', () => { if (el.value) validateField(el); });
    el.addEventListener('input', () => { if (el.closest('.field')?.classList.contains('is-invalid')) validateField(el); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = qsa('input[name], textarea[name]', form).filter((el) => RULES[el.name]);
    const fieldsOk = fields.map(validateField).every(Boolean);
    const choiceOk = validateChoice();
    if (!fieldsOk || !choiceOk) {
      (fields.find((f) => f.getAttribute('aria-invalid') === 'true') || qs('input', choice))?.focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const making = makingLabel(form);
    const buttonLabel = qs('.btn__label', submit);
    const buttonText = buttonLabel.textContent;
    submit.setAttribute('data-loading', '');
    buttonLabel.textContent = 'Sending…';
    status.innerHTML = '';
    try {
      const res = await fetch(enquiryEndpoint(form), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(enquiryPayload(data, making)),
      });
      const json = await res.json().catch(() => null);
      // FormSubmit answers 200 with success: "false" when an address is not activated yet.
      if (!res.ok || String(json?.success) !== 'true') throw new Error(json?.message || `HTTP ${res.status}`);
      form.reset();
      const first = escapeHtml(data.name.trim().split(' ')[0]);
      status.innerHTML = `<p class="ok">Thank you, ${first}. ${escapeHtml(form.dataset.success)}</p>`;
    } catch (err) {
      console.error('Enquiry not sent:', err.message);
      const { to, phone } = form.dataset;
      const call = phone ? ` or call <a href="tel:${phone.replace(/[^\d+]/g, '')}">${escapeHtml(phone)}</a>` : '';
      status.innerHTML = `<p class="err">We couldn't send your message just now. Please <a href="${escapeHtml(mailtoFallback(data, to, making))}">email it to us instead</a>${call}.</p>`;
    } finally {
      submit.removeAttribute('data-loading');
      buttonLabel.textContent = buttonText;
    }
  });
}
