import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage } = require('../locales.js');
const { LAW_META, RULES_2026, computeUrssaf, checkReviewDue } = require('../app.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('Class (A) FR UI languages (fr + en), complete labels, and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'fr']);
  const baseKeys = Object.keys(messages.en);
  const placeholders = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of baseKeys) {
      assert.ok(t[field]?.trim(), lang + ' ' + field);
      assert.equal(placeholders(t[field]), placeholders(messages.en[field]), lang + ' placeholder ' + field);
    }
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) {
      assert.ok(t[field], lang + ' missing data-text ' + field);
    }
  }
  assert.equal(detectLanguage(['pl-PL', 'fr-FR']), 'en');
  assert.equal(detectLanguage(['zh-Hant-TW']), 'en');
  assert.equal(detectLanguage(['fr-CA']), 'fr');
  assert.equal(detectLanguage([], 'fr-FR'), 'fr');
  assert.match(read('index.html'), /<html\b[^>]*data-region="FR"/);
});

test('URSSAF 2026 calculation rules: BIC/BNC, ACRE -25%/-50%, CFP, VL, and TVA alerts', () => {
  // BIC Vente: 12.3% social + 0.1% CFP = 12.4%
  const bicV = computeUrssaf({ cat: 'bic_vente', period: 'monthly', ca: 3500, acre: 'none', vl: false, cfpMode: 'artisan' });
  assert.equal(bicV.socialDue, 430.5);
  assert.equal(bicV.cfpDue, 3.5);
  assert.equal(bicV.totalDue, 434);
  assert.equal(bicV.net, 3066);
  assert.equal(bicV.annualCA, 42000);
  assert.equal(bicV.tvaLevel, 'safe');

  // BNC SSI 2026: 25.6% social + 0.2% CFP + 2.2% VL = 28.0%
  const bncS = computeUrssaf({ cat: 'bnc_ssi', period: 'monthly', ca: 3500, acre: 'none', vl: true, cfpMode: 'artisan' });
  assert.equal(bncS.socialDue, 896);
  assert.equal(bncS.cfpDue, 7);
  assert.equal(bncS.vlDue, 77);
  assert.equal(bncS.totalDue, 980);
  assert.equal(bncS.annualCA, 42000);
  assert.equal(bncS.tvaLevel, 'majore'); // > 41 250 €

  // ACRE -25% (post 07/2026) reduces social charges only, not CFP or VL
  const bncAcre25 = computeUrssaf({ cat: 'bnc_ssi', period: 'annual', ca: 30000, acre: '25', vl: true, cfpMode: 'artisan' });
  assert.equal(bncAcre25.socialDue, 5760); // 25.6% * 0.75 = 19.2% * 30000
  assert.equal(bncAcre25.cfpDue, 60);
  assert.equal(bncAcre25.vlDue, 660);
  assert.equal(bncAcre25.tvaLevel, 'near'); // 30000 / 37500 = 80%

  // ACRE -50% (pre 07/2026) on BIC Service commercial CFP 0.1%
  const bicSvcAcre50 = computeUrssaf({ cat: 'bic_service', period: 'annual', ca: 39000, acre: '50', vl: false, cfpMode: 'commercial' });
  assert.equal(bicSvcAcre50.socialDue, 4134); // 21.2% * 0.5 = 10.6% * 39000
  assert.equal(bicSvcAcre50.cfpDue, 39);
  assert.equal(bicSvcAcre50.tvaLevel, 'base'); // 37 500 < 39 000 <= 41 250

  // BNC CIPAV + Micro cap exceeded (> 83 600 €)
  const cipavOver = computeUrssaf({ cat: 'bnc_cipav', period: 'annual', ca: 90000, acre: 'none', vl: false });
  assert.equal(cipavOver.socialDue, 20880); // 23.2% * 90000
  assert.equal(cipavOver.tvaLevel, 'micro');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const directory = "<a id=\"moreApps\" href=\"https://peterkuo.github.io/webApps/\" target=\"_blank\" rel=\"noopener noreferrer\" data-text=\"otherApps\">Voir les autres applications de TaiOne ↗</a>";
  assert.ok(html.includes(directory));
  const stripped = html.replace(directory, "").replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: {
        match: async (url, options) => {
          assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
          return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
        }
      },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {
    registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} }
  };
  runInNewContext(read('sw.js'), {
    self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); }
  });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false, true]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = {
      update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} }
    };
    const document = {
      documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: true } : null
    };
    const active = {
      postMessage(message, [port]) {
        assert.equal(message, 'check-and-update');
        checks++;
        port.postMessage(10);
      }
    };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), {
      document, navigator, messages, RELEASE: 'v009',
      window: { __urssafCanApplyUpdate: () => !busy },
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ }
    });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names (all 18 languages required)', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), ['ar', 'bn', 'de', 'en', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'pt', 'ru', 'th', 'tr', 'vi', 'zh-CN', 'zh-TW']);
  validateDirectoryNames(names, 'fr-auto-entrepreneur');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), {
    self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); }
  });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=fr'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/fr-auto-entrepreneur/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=fr&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/fr-auto-entrepreneur/');
    assert.equal(u.searchParams.get('t'), 'fr-auto-entrepreneur');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///fr-auto-entrepreneur/index.html', 'http://localhost/fr-auto-entrepreneur/',
    'https://example.org/fr-auto-entrepreneur/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
      'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:fr-auto-entrepreneur:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('calculator-kit migration: LAW_META, reviewDue banner, strict guards, and self-contained bundle', () => {
  assert.equal(LAW_META.region, 'FR');
  assert.equal(LAW_META.taxYear, '2026');
  assert.equal(LAW_META.effectiveFrom, '2026-01-01');
  assert.equal(LAW_META.reviewDue, '2027-01-15');
  assert.match(LAW_META.officialUrl, /^https:\/\//);

  assert.equal(checkReviewDue(new Date('2027-01-15T12:00:00Z')).due, false);
  assert.equal(checkReviewDue(new Date('2027-01-16T12:00:00Z')).due, true);

  // Strict invalid input refusal (never silently coerces negative/malformed/over-limit to 0)
  for (const bad of [-1, -0.01, NaN, Infinity, 'abc', '10000000.01', 10000001]) {
    const res = computeUrssaf({ cat: 'bnc_ssi', period: 'annual', ca: bad, acre: 'none', vl: false });
    assert.equal(res.valid, false, 'Expected invalid for ca=' + String(bad));
    assert.equal(res.socialDue, null);
    assert.equal(res.totalDue, null);
    assert.equal(res.net, null);
    assert.equal(res.tvaLevel, null);
    assert.equal(res.withinMicroCap, null);
  }

  // Exact fractional ACRE -25% rate (12.3% * 0.75 = 9.225%) & HALF_UP boundary
  const halfUp = computeUrssaf({ cat: 'bic_vente', period: 'monthly', ca: 20, acre: '25', vl: false });
  assert.equal(halfUp.valid, true);
  assert.equal(halfUp.effectiveSocialPpm, 92250);
  assert.equal(halfUp.socialDue, 1.85);
  assert.equal(halfUp.cfpDue, 0.02);
  assert.equal(halfUp.totalDue, 1.87);
  assert.equal(halfUp.net, 18.13);

  // Permanent regressions for IEEE-754 half-cent drift fixed by calculator-kit BigInt engine:
  // 203100 * 0.09225 = 18735.975 exact -> HALF_UP 18735.98 (legacy JS float gave 18735.97)
  const fix1 = computeUrssaf({ cat: 'bic_vente', period: 'annual', ca: 203100, acre: '25', vl: true, cfpMode: 'commercial' });
  assert.equal(fix1.socialDue, 18735.98);
  assert.equal(fix1.totalDue, 20970.08);
  assert.equal(fix1.net, 182129.92);
  // 142091.25 * 0.212 = 30123.345 exact -> HALF_UP 30123.35 (legacy JS float gave 30123.34)
  const fix2 = computeUrssaf({ cat: 'bic_service', period: 'monthly', ca: 142091.25, acre: 'none', vl: false, cfpMode: 'artisan' });
  assert.equal(fix2.socialDue, 30123.35);
  assert.equal(fix2.totalDue, 30549.62);
  assert.equal(fix2.net, 111541.63);

  // 2026-2028 revalued micro ceilings inclusive checks
  assert.equal(computeUrssaf({ cat: 'bnc_ssi', period: 'annual', ca: 83600 }).withinMicroCap, true);
  assert.equal(computeUrssaf({ cat: 'bnc_ssi', period: 'annual', ca: 83600.01 }).withinMicroCap, false);
  assert.equal(computeUrssaf({ cat: 'bic_vente', period: 'annual', ca: 203100 }).withinMicroCap, true);
  assert.equal(computeUrssaf({ cat: 'bic_vente', period: 'annual', ca: 203100.01 }).withinMicroCap, false);

  // R236 single-repo self-containment & oracle alignment
  for (const file of ['calc-kit.js', 'calc-descriptor.js']) {
    assert.ok(existsSync(file), 'Missing compiled artifact: ' + file);
    assert.doesNotMatch(read(file), /webapp-kit/);
  }
  const oracles = JSON.parse(read('tools/oracles/index.json'));
  assert.ok(oracles.cases.length >= 12);
  for (const key of ['bic_vente', 'bic_service', 'bnc_ssi', 'bnc_cipav']) {
    assert.ok(Object.hasOwn(RULES_2026, key));
  }
});

test('v1 storage compatibility and lossless rollback round-trip', () => {
  const legacySaved = {
    schemaVersion: 1,
    cat: 'bnc_ssi',
    period: 'quarterly',
    ca: 12500.5,
    acre: '25',
    vl: true,
    cfpMode: 'commercial'
  };
  const computed = computeUrssaf(legacySaved);
  assert.equal(computed.valid, true);
  assert.equal(computed.annualCA, 50002);
  assert.equal(computed.cat, 'bnc_ssi');
  assert.equal(computed.period, 'quarterly');
  assert.equal(computed.acre, '25');
  assert.equal(computed.vl, true);
  assert.equal(computed.cfpMode, 'commercial');

  // Verify app.js persists numeric ca & schemaVersion: 1 so legacy rollback parses identically
  const appCode = read('app.js');
  assert.match(appCode, /stateKey\s*=\s*'fr-auto-entrepreneur\.state'/);
  assert.match(appCode, /langKey\s*=\s*'fr-auto-entrepreneur\.language'/);
  assert.match(appCode, /schemaVersion:\s*1/);
  assert.match(appCode, /ca:\s*s\.ca/);
});
