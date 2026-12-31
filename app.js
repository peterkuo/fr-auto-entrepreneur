'use strict';

// Load the single-repo self-contained calculator-kit bundle and descriptor.
const _calcKit = typeof CalculatorKit !== 'undefined'
  ? CalculatorKit
  : (typeof require === 'function' ? require('./calc-kit.js') : null);
const _calcDescriptor = typeof CalculatorDescriptor !== 'undefined'
  ? CalculatorDescriptor
  : (typeof require === 'function' ? require('./calc-descriptor.js') : null);

if (!_calcKit || !_calcDescriptor) {
  throw new Error('calculator-kit runtime or descriptor failed to load');
}

const _engine = _calcKit.createCalculatorEngine(_calcDescriptor);
const _params2026 = _calcDescriptor.params.fr2026;
const MAX_CA_MINOR = 1000000000n; // 10,000,000.00 EUR

// Standard R130/R196 legal metadata synchronized with tools/calculator-kit/descriptor.json.
const LAW_META = Object.freeze({
  region: _calcDescriptor.LAW_META.region,
  jurisdiction: _calcDescriptor.LAW_META.jurisdiction,
  taxYear: _calcDescriptor.LAW_META.taxYear,
  effectiveFrom: _calcDescriptor.LAW_META.effectiveFrom,
  effectiveTo: _calcDescriptor.LAW_META.effectiveTo,
  reviewDue: _calcDescriptor.LAW_META.reviewDue,
  authority: _calcDescriptor.LAW_META.authority,
  officialUrl: _calcDescriptor.LAW_META.officialUrl,
  timeZone: _calcDescriptor.LAW_META.timeZone
});

// Derived read-only view for backward compatibility with legacy callers and tests.
const RULES_2026 = Object.freeze(Object.fromEntries(
  Object.entries(_params2026.categories).map(([catKey, row]) => [
    catKey,
    Object.freeze({
      socialRate: Number(row.socialBps) / 10000,
      cfpArtisan: Number(row.cfpArtisanPpm) / 1000000,
      cfpCommercial: Number(row.cfpCommercialPpm) / 1000000,
      vlRate: Number(row.vlPpm) / 1000000,
      tvaBase: Number(row.tvaBaseMinor) / 100,
      tvaMajore: Number(row.tvaMajoreMinor) / 100,
      microCap: Number(row.microCapMinor) / 100
    })
  ])
));

const VALID_PERIODS = Object.freeze(['monthly', 'quarterly', 'annual']);
const VALID_ACRES = Object.freeze(['none', '25', '50']);
const ACRE_DISCOUNT = Object.freeze({ none: 0, '25': 0.25, '50': 0.5 });

function checkReviewDue(now = new Date()) {
  const status = _calcKit.checkLawReviewDue(LAW_META, now);
  return {
    due: Boolean(status.due),
    reviewDue: LAW_META.reviewDue,
    localDate: status.localDate
  };
}

function parseCanonicalCa(raw) {
  if (raw === undefined || raw === null) return { status: 'missing', minor: null, engineStr: '' };
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return { status: 'invalid', minor: null, engineStr: '' };
    if (raw < 0) return { status: 'outOfRange', minor: null, engineStr: '' };
    const text = String(raw);
    if (/[eE]/.test(text)) {
      if (raw > 10000000) return { status: 'outOfRange', minor: null, engineStr: '' };
      return { status: 'invalid', minor: null, engineStr: '' };
    }
    raw = text;
  }
  if (typeof raw !== 'string') return { status: 'invalid', minor: null, engineStr: '' };
  const parsed = _calcKit.parseStrictInputNumber(raw, {
    digits: 2,
    decimal: '.',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: 0n,
    max: MAX_CA_MINOR
  });
  if (parsed.status !== 'ok') {
    return { status: parsed.status, minor: null, reason: parsed.reason, engineStr: '' };
  }
  return {
    status: 'ok',
    minor: parsed.value,
    engineStr: _calcKit.formatMinorToDecimalString(parsed.value, 2, ',')
  };
}

function parseCaByLanguage(raw, lang) {
  const text = typeof raw === 'string' ? raw : String(raw ?? '');
  if (!text.trim()) return { status: 'missing', minor: null, engineStr: '', numeric: 0 };
  const isFr = lang === 'fr';
  const parsed = _calcKit.parseStrictInputNumber(text, {
    digits: 2,
    decimal: isFr ? ',' : '.',
    group: isFr ? '.' : ',',
    allowGrouping: !isFr,
    allowSpaceGrouping: isFr,
    signed: false,
    min: 0n,
    max: MAX_CA_MINOR
  });
  if (parsed.status !== 'ok') {
    return { status: parsed.status, minor: null, reason: parsed.reason, engineStr: '', numeric: null };
  }
  const dotStr = _calcKit.formatMinorToDecimalString(parsed.value, 2, '.');
  return {
    status: 'ok',
    minor: parsed.value,
    engineStr: _calcKit.formatMinorToDecimalString(parsed.value, 2, ','),
    numeric: Number(dotStr)
  };
}

function formatCaForInput(minor, lang) {
  const decimal = lang === 'fr' ? ',' : '.';
  const m = typeof minor === 'bigint' ? minor : BigInt(minor);
  if (m === 0n) return '';
  if (m % 100n === 0n) return (m / 100n).toString();
  const full = _calcKit.formatMinorToDecimalString(m, 2, decimal);
  return full.replace(/0$/, '');
}

function minorToEurNumber(minor) {
  return Number(_calcKit.formatMinorToDecimalString(minor, 2, '.'));
}

function computeUrssaf(input = {}) {
  const cat = Object.hasOwn(RULES_2026, input.cat) ? input.cat : 'bic_vente';
  const period = VALID_PERIODS.includes(input.period) ? input.period : 'monthly';
  const acre = VALID_ACRES.includes(input.acre) ? input.acre : 'none';
  const cfpMode = input.cfpMode === 'commercial' ? 'commercial' : 'artisan';
  const vl = Boolean(input.vl);

  const caCheck = parseCanonicalCa(input.ca);
  if (caCheck.status !== 'ok') {
    return {
      valid: false,
      status: caCheck.status,
      errorField: 'ca',
      cat,
      period,
      acre,
      cfpMode,
      vl,
      ca: null,
      discount: ACRE_DISCOUNT[acre],
      effectiveSocialRate: null,
      cfpRate: null,
      vlRate: null,
      totalRate: null,
      socialDue: null,
      cfpDue: null,
      vlDue: null,
      totalDue: null,
      net: null,
      annualCA: null,
      tvaBase: RULES_2026[cat].tvaBase,
      tvaMajore: RULES_2026[cat].tvaMajore,
      microCap: RULES_2026[cat].microCap,
      tvaLevel: null,
      tvaPctOfBase: null,
      headroomBase: null,
      ceilingEur: RULES_2026[cat].microCap,
      withinMicroCap: null
    };
  }

  const evalRes = _engine.evaluate({
    cat,
    period,
    ca: caCheck.engineStr,
    acre,
    vl,
    cfpMode
  });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      valid: false,
      status: evalRes.status,
      errorField: evalRes.errorField || 'ca',
      cat,
      period,
      acre,
      cfpMode,
      vl,
      ca: null,
      discount: ACRE_DISCOUNT[acre],
      effectiveSocialRate: null,
      cfpRate: null,
      vlRate: null,
      totalRate: null,
      socialDue: null,
      cfpDue: null,
      vlDue: null,
      totalDue: null,
      net: null,
      annualCA: null,
      tvaBase: RULES_2026[cat].tvaBase,
      tvaMajore: RULES_2026[cat].tvaMajore,
      microCap: RULES_2026[cat].microCap,
      tvaLevel: null,
      tvaPctOfBase: null,
      headroomBase: null,
      ceilingEur: RULES_2026[cat].microCap,
      withinMicroCap: null
    };
  }

  const o = evalRes.snapshot.outputs;
  return {
    valid: true,
    status: 'ok',
    errorField: null,
    ruleSetId: evalRes.ruleSetId,
    cat,
    period,
    acre,
    cfpMode,
    vl,
    ca: minorToEurNumber(o.checkedCaMinor),
    discount: ACRE_DISCOUNT[acre],
    effectiveSocialPpm: Number(o.effectiveSocialPpm),
    cfpPpm: Number(o.cfpPpm),
    vlPpm: Number(o.vlPpm),
    totalRatePpm: Number(o.totalRatePpm),
    effectiveSocialRate: Number(o.effectiveSocialPpm) / 1000000,
    cfpRate: Number(o.cfpPpm) / 1000000,
    vlRate: Number(o.vlPpm) / 1000000,
    totalRate: Number(o.totalRatePpm) / 1000000,
    socialDueMinor: o.socialDueMinor.toString(),
    cfpDueMinor: o.cfpDueMinor.toString(),
    vlDueMinor: o.vlDueMinor.toString(),
    totalDueMinor: o.totalDueMinor.toString(),
    netMinor: o.netMinor.toString(),
    annualCaMinor: o.annualCaMinor.toString(),
    socialDue: minorToEurNumber(o.socialDueMinor),
    cfpDue: minorToEurNumber(o.cfpDueMinor),
    vlDue: minorToEurNumber(o.vlDueMinor),
    totalDue: minorToEurNumber(o.totalDueMinor),
    net: minorToEurNumber(o.netMinor),
    annualCA: minorToEurNumber(o.annualCaMinor),
    tvaBase: Number(o.tvaBaseMinor) / 100,
    tvaMajore: Number(o.tvaMajoreMinor) / 100,
    microCap: Number(o.microCapMinor) / 100,
    ceilingEur: Number(o.ceilingEur),
    withinMicroCap: Boolean(o.withinMicroCap),
    tvaLevel: o.tvaLevel,
    tvaPctOfBase: Number(o.tvaPctOfBase),
    headroomBase: Number(o.headroomBaseEur)
  };
}

async function copyWithSelection(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch { /* Fall back to hidden textarea selection below. */ }
  const field = document.createElement('textarea');
  const focus = document.activeElement;
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  try {
    (document.querySelector('dialog:modal') || document.body).append(field);
    field.focus({ preventScroll: true });
    field.select();
    if (!document.execCommand('copy')) throw new Error('Copy unavailable');
  } finally {
    field.remove();
    focus?.focus({ preventScroll: true });
  }
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const langKey = 'fr-auto-entrepreneur.language';
  const stateKey = 'fr-auto-entrepreneur.state';
  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const undoBtn = el('undoBtn');
  const caInput = el('caInput');
  const caError = el('caError');
  const shareBtn = el('shareBtn');
  const lawReviewNotice = el('lawReviewNotice');

  const DERIVED_OUTPUT_IDS = [
    'netOutput',
    'dueOutput',
    'totalRateVal',
    'tvaProj',
    'tvaHeadroomText'
  ];

  let toastTimer = 0;
  let undoSnapshot = null;
  let invalidDraft = null; // { raw: string, status: 'invalid' | 'outOfRange' }

  const DEFAULT_STATE = Object.freeze({
    schemaVersion: 1,
    cat: 'bic_vente',
    period: 'monthly',
    ca: 0,
    acre: 'none',
    vl: false,
    cfpMode: 'artisan'
  });

  function showToast(message, durationMs = 1800, onUndo = null) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    undoSnapshot = onUndo;
    if (undoBtn) undoBtn.hidden = !onUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoSnapshot = null;
      if (undoBtn) undoBtn.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, durationMs);
  }

  function loadState() {
    let saved = null;
    try {
      const raw = localStorage.getItem(stateKey);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = null;
    }
    const base = { ...DEFAULT_STATE };
    if (saved && typeof saved === 'object') {
      if (Object.hasOwn(RULES_2026, saved.cat)) base.cat = saved.cat;
      if (VALID_PERIODS.includes(saved.period)) base.period = saved.period;
      if (VALID_ACRES.includes(saved.acre)) base.acre = saved.acre;
      if (saved.cfpMode === 'commercial' || saved.cfpMode === 'artisan') base.cfpMode = saved.cfpMode;
      if (typeof saved.vl === 'boolean') base.vl = saved.vl;
      const caCheck = parseCanonicalCa(saved.ca);
      if (caCheck.status === 'ok') base.ca = minorToEurNumber(caCheck.minor);
    }
    if (location.hash && location.hash.length > 1) {
      const hp = new URLSearchParams(location.hash.slice(1));
      const hCat = hp.get('cat');
      const hPeriod = hp.get('p');
      const hAcre = hp.get('acre');
      const hVl = hp.get('vl');
      const hCa = hp.get('ca');
      if (Object.hasOwn(RULES_2026, hCat)) base.cat = hCat;
      if (VALID_PERIODS.includes(hPeriod)) base.period = hPeriod;
      if (VALID_ACRES.includes(hAcre)) base.acre = hAcre;
      if (hVl === '1' || hVl === '0') base.vl = hVl === '1';
      if (hCa !== null && hCa !== '') {
        const caCheck = parseCanonicalCa(hCa);
        if (caCheck.status === 'ok') base.ca = minorToEurNumber(caCheck.minor);
      }
    }
    return base;
  }

  function saveState(s) {
    // Persist backward-compatible schemaVersion: 1 numeric JSON payload for lossless rollback.
    try {
      localStorage.setItem(stateKey, JSON.stringify({
        schemaVersion: 1,
        cat: s.cat,
        period: s.period,
        ca: s.ca,
        acre: s.acre,
        vl: Boolean(s.vl),
        cfpMode: s.cfpMode
      }));
    } catch {}
  }

  let state = loadState();
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(langKey)); } catch {}

  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function activeLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function formatEuro(val, lang, decimals = 0) {
    const loc = lang === 'fr' ? 'fr-FR' : 'en-GB';
    const hasCents = decimals > 0 || Math.abs(val - Math.round(val)) >= 0.005;
    return new Intl.NumberFormat(loc, {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: hasCents ? 2 : 0
    }).format(val);
  }

  function formatPctFromPpm(ppm, lang) {
    const loc = lang === 'fr' ? 'fr-FR' : 'en-GB';
    const pct = ppm / 10000;
    const digits = ppm % 100 === 0 ? 2 : 3;
    return new Intl.NumberFormat(loc, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(pct) + (lang === 'fr' ? '\u00a0%' : '%');
  }

  function tpl(str, vars) {
    return String(str || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  }

  function syncCaDisplay(lang) {
    const caCheck = parseCanonicalCa(state.ca);
    caInput.value = caCheck.status === 'ok' ? formatCaForInput(caCheck.minor, lang) : '';
  }

  function setBreakdownText(id, amountText, suffixText) {
    const node = el(id);
    if (!node) return;
    if (!suffixText) {
      node.textContent = amountText;
      return;
    }
    const rateEl = document.createElement('small');
    rateEl.textContent = suffixText;
    node.replaceChildren(document.createTextNode(amountText + ' '), rateEl);
  }

  function updateLawReviewBanner(t) {
    if (!lawReviewNotice) return;
    const dueInfo = checkReviewDue(new Date());
    if (dueInfo.due) {
      lawReviewNotice.textContent = tpl(t.lawReviewDueBanner, {
        year: LAW_META.taxYear,
        date: dueInfo.reviewDue
      });
      lawReviewNotice.hidden = false;
    } else {
      lawReviewNotice.textContent = '';
      lawReviewNotice.hidden = true;
    }
  }

  function render() {
    const lang = activeLang();
    const t = messages[lang] || messages.en;
    updateLawReviewBanner(t);

    for (const btn of document.querySelectorAll('[data-cat]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.cat === state.cat));
    }
    for (const btn of document.querySelectorAll('[data-period]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.period === state.period));
    }
    for (const btn of document.querySelectorAll('[data-acre]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.acre === state.acre));
    }
    el('vlToggle').checked = Boolean(state.vl);
    el('cfpMode').value = state.cfpMode;
    el('vlRateHint').textContent = t['vlHint_' + state.cat];

    const panel = el('tvaPanel');
    const rule = RULES_2026[state.cat] || RULES_2026.bic_vente;

    if (invalidDraft) {
      caInput.setAttribute('aria-invalid', 'true');
      caError.textContent = invalidDraft.status === 'outOfRange' ? t.caErrorRange : t.caErrorInvalid;
      caError.hidden = false;
      shareBtn.disabled = true;

      _calcKit.retractDerivedOutputs(DERIVED_OUTPUT_IDS, { placeholder: '—', doc: document });
      el('socialRowLabel').textContent = state.acre !== 'none'
        ? tpl(t.rowSocialAcre, { pct: Math.round(ACRE_DISCOUNT[state.acre] * 100) })
        : t.rowSocial;
      setBreakdownText('socialVal', '—', '');
      setBreakdownText('cfpVal', '—', '');
      setBreakdownText('vlVal', '—', '');

      panel.dataset.level = 'invalid';
      el('tvaStatusText').textContent = t.tvaStatusInvalid;
      el('meterFill').style.width = '0%';
      el('markerBase').style.left = ((rule.tvaBase / rule.microCap) * 100).toFixed(1) + '%';
      el('markerMajore').style.left = ((rule.tvaMajore / rule.microCap) * 100).toFixed(1) + '%';
      el('limitBaseText').textContent = tpl(t.tvaLimitBase, { limit: formatEuro(rule.tvaBase, lang) });
      el('limitMajoreText').textContent = tpl(t.tvaLimitMajore, { limit: formatEuro(rule.tvaMajore, lang) });
      el('limitMicroText').textContent = tpl(t.tvaLimitMicro, { limit: formatEuro(rule.microCap, lang) });
      return;
    }

    caInput.removeAttribute('aria-invalid');
    caError.textContent = '';
    caError.hidden = true;
    shareBtn.disabled = false;

    if (document.activeElement !== caInput) {
      syncCaDisplay(lang);
    }

    const res = computeUrssaf(state);
    el('netOutput').textContent = formatEuro(res.net, lang);
    el('dueOutput').textContent = formatEuro(res.totalDue, lang);

    const socialLabel = el('socialRowLabel');
    socialLabel.textContent = res.discount > 0
      ? tpl(t.rowSocialAcre, { pct: Math.round(res.discount * 100) })
      : t.rowSocial;
    setBreakdownText('socialVal', formatEuro(res.socialDue, lang), '(' + formatPctFromPpm(res.effectiveSocialPpm, lang) + ')');
    setBreakdownText('cfpVal', formatEuro(res.cfpDue, lang), '(' + formatPctFromPpm(res.cfpPpm, lang) + ')');

    if (res.vl) {
      setBreakdownText('vlVal', formatEuro(res.vlDue, lang), '(' + formatPctFromPpm(res.vlPpm, lang) + ')');
    } else {
      const offEl = document.createElement('small');
      offEl.textContent = t.rowVlOff;
      el('vlVal').replaceChildren(offEl);
    }

    el('totalRateVal').textContent = formatPctFromPpm(res.totalRatePpm, lang);

    panel.dataset.level = res.tvaLevel;
    el('tvaProj').textContent = res.period === 'annual'
      ? tpl(t.tvaAnnualDirect, { amount: formatEuro(res.annualCA, lang) })
      : tpl(t.tvaAnnualProj, { amount: formatEuro(res.annualCA, lang) });

    let statusMsg = t.tvaStatusSafe;
    if (res.tvaLevel === 'near') statusMsg = tpl(t.tvaStatusNear, { pct: res.tvaPctOfBase });
    else if (res.tvaLevel === 'base') statusMsg = t.tvaStatusBase;
    else if (res.tvaLevel === 'majore') statusMsg = t.tvaStatusMajore;
    else if (res.tvaLevel === 'micro') statusMsg = t.tvaStatusMicro;
    el('tvaStatusText').textContent = statusMsg;

    const fillPct = res.microCap > 0 ? Math.min(100, (res.annualCA / res.microCap) * 100) : 0;
    const basePct = (res.tvaBase / res.microCap) * 100;
    const majPct = (res.tvaMajore / res.microCap) * 100;
    el('meterFill').style.width = fillPct.toFixed(1) + '%';
    el('markerBase').style.left = basePct.toFixed(1) + '%';
    el('markerMajore').style.left = majPct.toFixed(1) + '%';

    el('limitBaseText').textContent = tpl(t.tvaLimitBase, { limit: formatEuro(res.tvaBase, lang) });
    el('limitMajoreText').textContent = tpl(t.tvaLimitMajore, { limit: formatEuro(res.tvaMajore, lang) });
    el('limitMicroText').textContent = tpl(t.tvaLimitMicro, { limit: formatEuro(res.microCap, lang) });
    el('tvaHeadroomText').textContent = res.annualCA <= res.tvaBase
      ? tpl(t.tvaHeadroom, { amount: formatEuro(res.headroomBase, lang) })
      : '';
  }

  function translate() {
    const code = activeLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    document.title = t.appName;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
    for (const node of document.querySelectorAll('[data-text]')) {
      const val = t[node.dataset.text];
      if (val !== undefined) node.textContent = val;
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'fr-auto-entrepreneur', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    if (!invalidDraft) syncCaDisplay(code);
    render();
  }

  function updateState(patch) {
    state = { ...state, ...patch };
    saveState(state);
    render();
  }

  language.addEventListener('change', () => {
    const prevLang = activeLang();
    choice = matchLanguage(language.value);
    const nextLang = activeLang();
    try {
      if (choice) localStorage.setItem(langKey, choice);
      else localStorage.removeItem(langKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    // Keep a valid draft aligned with the new locale separator rules when switching fr <-> en.
    if (invalidDraft) {
      const reparsed = parseCaByLanguage(invalidDraft.raw, nextLang);
      if (reparsed.status === 'ok') {
        invalidDraft = null;
        state = { ...state, ca: reparsed.numeric };
        saveState(state);
        caInput.value = formatCaForInput(reparsed.minor, nextLang);
      }
    } else if (prevLang !== nextLang) {
      syncCaDisplay(nextLang);
    }
    translate();
  });

  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').addEventListener('click', () => dialog.showModal());

  for (const btn of document.querySelectorAll('[data-cat]')) {
    btn.addEventListener('click', () => updateState({ cat: btn.dataset.cat }));
  }
  for (const btn of document.querySelectorAll('[data-period]')) {
    btn.addEventListener('click', () => updateState({ period: btn.dataset.period }));
  }
  for (const btn of document.querySelectorAll('[data-acre]')) {
    btn.addEventListener('click', () => updateState({ acre: btn.dataset.acre }));
  }

  caInput.addEventListener('input', e => {
    const raw = e.target.value;
    const parsed = parseCaByLanguage(raw, activeLang());
    if (parsed.status === 'missing') {
      invalidDraft = null;
      updateState({ ca: 0 });
    } else if (parsed.status === 'ok') {
      invalidDraft = null;
      updateState({ ca: parsed.numeric });
    } else {
      invalidDraft = { raw, status: parsed.status === 'outOfRange' ? 'outOfRange' : 'invalid' };
      render();
    }
  });

  el('sampleBtn').addEventListener('click', () => {
    invalidDraft = null;
    updateState({ ca: 3500 });
    caInput.value = '3500';
  });

  el('vlToggle').addEventListener('change', e => {
    updateState({ vl: e.target.checked });
  });

  el('cfpMode').addEventListener('change', e => {
    updateState({ cfpMode: e.target.value });
  });

  el('resetBtn').addEventListener('click', () => {
    const prev = { ...state };
    const prevDraft = invalidDraft ? { ...invalidDraft } : null;
    const t = messages[activeLang()];
    invalidDraft = null;
    state = { ...DEFAULT_STATE };
    saveState(state);
    caInput.value = '';
    render();
    showToast(t.resetToast, 4000, () => {
      state = prev;
      invalidDraft = prevDraft;
      saveState(state);
      if (prevDraft) caInput.value = prevDraft.raw;
      else syncCaDisplay(activeLang());
      render();
    });
  });

  undoBtn.addEventListener('click', () => {
    if (typeof undoSnapshot === 'function') {
      const fn = undoSnapshot;
      undoSnapshot = null;
      fn();
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
      undoBtn.hidden = true;
    }
  });

  shareBtn.addEventListener('click', async () => {
    if (invalidDraft) return;
    const lang = activeLang();
    const t = messages[lang];
    const res = computeUrssaf(state);
    if (!res.valid) return;
    const hash = new URLSearchParams({
      cat: res.cat,
      ca: String(res.ca),
      p: res.period,
      acre: res.acre,
      vl: res.vl ? '1' : '0'
    }).toString();
    const shareUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/fr-auto-entrepreneur/#' + hash
      : location.origin + location.pathname + '#' + hash;
    const summary = [
      `${t.appName} (${t['cat_' + res.cat]})`,
      `CA (${t['period_' + res.period]}): ${formatEuro(res.ca, lang)}`,
      `${t.urssafTotalLabel}: ${formatEuro(res.totalDue, lang)} (${formatPctFromPpm(res.totalRatePpm, lang)})`,
      `${t.netLabel}: ${formatEuro(res.net, lang)}`,
      shareUrl
    ].join('\n');

    let shared = false;
    if (navigator.share && location.protocol !== 'file:') {
      try {
        await navigator.share({ title: t.appName, text: summary, url: shareUrl });
        shared = true;
      } catch {}
    }
    if (!shared) {
      try {
        await copyWithSelection(summary);
        shared = true;
      } catch {}
    }
    showToast(t.copiedToast);
  });

  el('errorResetBtn').addEventListener('click', () => {
    try { localStorage.removeItem(stateKey); } catch {}
    try { localStorage.removeItem(langKey); } catch {}
    invalidDraft = null;
    state = { ...DEFAULT_STATE };
    choice = undefined;
    caInput.value = '';
    const banner = el('errorFallback');
    if (banner) banner.hidden = true;
    translate();
  });

  function showFatalBanner() {
    const banner = el('errorFallback');
    if (banner) banner.hidden = false;
  }
  window.addEventListener('error', showFatalBanner);
  window.addEventListener('unhandledrejection', showFatalBanner);

  document.addEventListener('keydown', e => {
    if (e.key === '?' && !dialog.open && document.activeElement?.tagName !== 'INPUT') {
      dialog.showModal();
    }
  });

  // Expose site update guard so installed app never reloads over active work or invalid draft.
  window.__urssafCanApplyUpdate = () => !invalidDraft && state.ca === 0;
  translate();
}

if (typeof module !== 'undefined') {
  module.exports = { LAW_META, RULES_2026, computeUrssaf, checkReviewDue };
}

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
