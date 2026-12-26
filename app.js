'use strict';

// Official 2026 French Micro-Entrepreneur constants (URSSAF / impots.gouv.fr / service-public.gouv.fr).
const RULES_2026 = Object.freeze({
  bic_vente: {
    socialRate: 0.123,
    cfpArtisan: 0.001,
    cfpCommercial: 0.001,
    vlRate: 0.01,
    tvaBase: 85000,
    tvaMajore: 93500,
    microCap: 203100
  },
  bic_service: {
    socialRate: 0.212,
    cfpArtisan: 0.003,
    cfpCommercial: 0.001,
    vlRate: 0.017,
    tvaBase: 37500,
    tvaMajore: 41250,
    microCap: 83600
  },
  bnc_ssi: {
    socialRate: 0.256,
    cfpArtisan: 0.002,
    cfpCommercial: 0.002,
    vlRate: 0.022,
    tvaBase: 37500,
    tvaMajore: 41250,
    microCap: 83600
  },
  bnc_cipav: {
    socialRate: 0.232,
    cfpArtisan: 0.002,
    cfpCommercial: 0.002,
    vlRate: 0.022,
    tvaBase: 37500,
    tvaMajore: 41250,
    microCap: 83600
  }
});

const PERIOD_FACTOR = Object.freeze({ monthly: 12, quarterly: 4, annual: 1 });
const ACRE_DISCOUNT = Object.freeze({ none: 0, '25': 0.25, '50': 0.5 });

function computeUrssaf(input) {
  const cat = Object.hasOwn(RULES_2026, input.cat) ? input.cat : 'bic_vente';
  const period = Object.hasOwn(PERIOD_FACTOR, input.period) ? input.period : 'monthly';
  const acre = Object.hasOwn(ACRE_DISCOUNT, input.acre) ? input.acre : 'none';
  const cfpMode = input.cfpMode === 'commercial' ? 'commercial' : 'artisan';
  const vl = Boolean(input.vl);
  const rawCa = Number(input.ca);
  const ca = Number.isFinite(rawCa) && rawCa > 0 ? Math.min(rawCa, 10000000) : 0;

  const rule = RULES_2026[cat];
  const discount = ACRE_DISCOUNT[acre];
  const effectiveSocialRate = rule.socialRate * (1 - discount);
  const cfpRate = cfpMode === 'commercial' ? rule.cfpCommercial : rule.cfpArtisan;
  const vlRate = vl ? rule.vlRate : 0;
  const totalRate = effectiveSocialRate + cfpRate + vlRate;

  const socialDue = Math.round(ca * effectiveSocialRate * 100) / 100;
  const cfpDue = Math.round(ca * cfpRate * 100) / 100;
  const vlDue = Math.round(ca * vlRate * 100) / 100;
  const totalDue = Math.round((socialDue + cfpDue + vlDue) * 100) / 100;
  const net = Math.max(0, Math.round((ca - totalDue) * 100) / 100);

  const annualCA = Math.round(ca * PERIOD_FACTOR[period] * 100) / 100;
  let tvaLevel = 'safe';
  if (annualCA > rule.microCap) tvaLevel = 'micro';
  else if (annualCA > rule.tvaMajore) tvaLevel = 'majore';
  else if (annualCA > rule.tvaBase) tvaLevel = 'base';
  else if (annualCA >= rule.tvaBase * 0.8 && annualCA > 0) tvaLevel = 'near';

  return {
    cat,
    period,
    acre,
    cfpMode,
    vl,
    ca,
    discount,
    effectiveSocialRate,
    cfpRate,
    vlRate,
    totalRate,
    socialDue,
    cfpDue,
    vlDue,
    totalDue,
    net,
    annualCA,
    tvaBase: rule.tvaBase,
    tvaMajore: rule.tvaMajore,
    microCap: rule.microCap,
    tvaLevel,
    tvaPctOfBase: rule.tvaBase > 0 ? Math.round((annualCA / rule.tvaBase) * 100) : 0,
    headroomBase: Math.max(0, Math.round(rule.tvaBase - annualCA))
  };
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

  let toastTimer = 0;
  let undoSnapshot = null;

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
      if (Object.hasOwn(PERIOD_FACTOR, saved.period)) base.period = saved.period;
      if (Object.hasOwn(ACRE_DISCOUNT, saved.acre)) base.acre = saved.acre;
      if (saved.cfpMode === 'commercial' || saved.cfpMode === 'artisan') base.cfpMode = saved.cfpMode;
      if (typeof saved.vl === 'boolean') base.vl = saved.vl;
      const numCa = Number(saved.ca);
      if (Number.isFinite(numCa) && numCa >= 0 && numCa <= 10000000) base.ca = numCa;
    }
    if (location.hash && location.hash.length > 1) {
      const hp = new URLSearchParams(location.hash.slice(1));
      const hCat = hp.get('cat');
      const hPeriod = hp.get('p');
      const hAcre = hp.get('acre');
      const hVl = hp.get('vl');
      const hCa = hp.get('ca');
      if (Object.hasOwn(RULES_2026, hCat)) base.cat = hCat;
      if (Object.hasOwn(PERIOD_FACTOR, hPeriod)) base.period = hPeriod;
      if (Object.hasOwn(ACRE_DISCOUNT, hAcre)) base.acre = hAcre;
      if (hVl === '1' || hVl === '0') base.vl = hVl === '1';
      if (hCa !== null && hCa !== '') {
        const n = Number(hCa);
        if (Number.isFinite(n) && n >= 0 && n <= 10000000) base.ca = n;
      }
    }
    return base;
  }

  function saveState(s) {
    try {
      localStorage.setItem(stateKey, JSON.stringify({ ...s, schemaVersion: 1 }));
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

  function formatPct(rate, lang) {
    const loc = lang === 'fr' ? 'fr-FR' : 'en-GB';
    return new Intl.NumberFormat(loc, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(rate * 100) + ' %';
  }

  function tpl(str, vars) {
    return String(str || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  }

  function render() {
    const lang = activeLang();
    const t = messages[lang] || messages.en;
    const res = computeUrssaf(state);

    for (const btn of document.querySelectorAll('[data-cat]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.cat === res.cat));
    }
    for (const btn of document.querySelectorAll('[data-period]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.period === res.period));
    }
    for (const btn of document.querySelectorAll('[data-acre]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.acre === res.acre));
    }

    const caInput = el('caInput');
    if (document.activeElement !== caInput) {
      caInput.value = res.ca > 0 ? String(res.ca) : '';
    }
    el('vlToggle').checked = res.vl;
    el('cfpMode').value = res.cfpMode;
    el('vlRateHint').textContent = t['vlHint_' + res.cat];

    el('netOutput').textContent = formatEuro(res.net, lang);
    el('dueOutput').textContent = formatEuro(res.totalDue, lang);

    const socialLabel = el('socialRowLabel');
    socialLabel.textContent = res.discount > 0
      ? tpl(t.rowSocialAcre, { pct: Math.round(res.discount * 100) })
      : t.rowSocial;
    el('socialVal').innerHTML = '';
    el('socialVal').append(document.createTextNode(formatEuro(res.socialDue, lang) + ' '));
    const sRateEl = document.createElement('small');
    sRateEl.textContent = '(' + formatPct(res.effectiveSocialRate, lang) + ')';
    el('socialVal').append(sRateEl);

    el('cfpVal').innerHTML = '';
    el('cfpVal').append(document.createTextNode(formatEuro(res.cfpDue, lang) + ' '));
    const cRateEl = document.createElement('small');
    cRateEl.textContent = '(' + formatPct(res.cfpRate, lang) + ')';
    el('cfpVal').append(cRateEl);

    el('vlVal').innerHTML = '';
    if (res.vl) {
      el('vlVal').append(document.createTextNode(formatEuro(res.vlDue, lang) + ' '));
      const vRateEl = document.createElement('small');
      vRateEl.textContent = '(' + formatPct(res.vlRate, lang) + ')';
      el('vlVal').append(vRateEl);
    } else {
      const offEl = document.createElement('small');
      offEl.textContent = t.rowVlOff;
      el('vlVal').append(offEl);
    }

    el('totalRateVal').textContent = formatPct(res.totalRate, lang);

    // TVA & Micro Ceiling panel
    const panel = el('tvaPanel');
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
    render();
  }

  function updateState(patch) {
    state = { ...state, ...patch };
    saveState(state);
    render();
  }

  language.addEventListener('change', () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langKey, choice);
      else localStorage.removeItem(langKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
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

  el('caInput').addEventListener('input', e => {
    const val = Number(e.target.value);
    updateState({ ca: Number.isFinite(val) && val > 0 ? Math.min(val, 10000000) : 0 });
  });

  el('sampleBtn').addEventListener('click', () => {
    updateState({ ca: 3500 });
    el('caInput').value = '3500';
  });

  el('vlToggle').addEventListener('change', e => {
    updateState({ vl: e.target.checked });
  });

  el('cfpMode').addEventListener('change', e => {
    updateState({ cfpMode: e.target.value });
  });

  el('resetBtn').addEventListener('click', () => {
    const prev = { ...state };
    const t = messages[activeLang()];
    state = { ...DEFAULT_STATE };
    saveState(state);
    el('caInput').value = '';
    render();
    showToast(t.resetToast, 4000, () => {
      state = prev;
      saveState(state);
      el('caInput').value = state.ca > 0 ? String(state.ca) : '';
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

  el('shareBtn').addEventListener('click', async () => {
    const lang = activeLang();
    const t = messages[lang];
    const res = computeUrssaf(state);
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
      `${t.urssafTotalLabel}: ${formatEuro(res.totalDue, lang)} (${formatPct(res.totalRate, lang)})`,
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
    if (!shared && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(summary);
        shared = true;
      } catch {}
    }
    showToast(t.copiedToast);
  });

  el('errorResetBtn').addEventListener('click', () => {
    try { localStorage.removeItem(stateKey); } catch {}
    try { localStorage.removeItem(langKey); } catch {}
    state = { ...DEFAULT_STATE };
    choice = undefined;
    el('caInput').value = '';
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

  // Expose pure calculation check for automated tests and site update guard.
  window.__urssafCanApplyUpdate = () => state.ca === 0;
  translate();
}

if (typeof module !== 'undefined') module.exports = { RULES_2026, computeUrssaf };
