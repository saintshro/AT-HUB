const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const ROOT = '1ZZ5Y48B_pFdhEqqWnCIKOZtTjr_324_J';
const MASTER = '1fXLJmWgj21_0TfAN3aCO28PIR841qfM_';
const V5 = '1pm7TrwcZ11FEqlEylhJm1E07S95L62mz';
const V6 = '1Ea6zzGRZb4XpXzrDGZdTejbpVXqvp1xJ';
function setup({ changedMain = false, denied = false } = {}) {
  const elements = new Map();
  function element() { return { disabled: false, textContent: '', children: [], events: {}, replaceChildren() { this.children = []; }, append(x) { this.children.push(x); }, addEventListener(k, fn) { this.events[k] = fn; } }; }
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, createElement: element };
  const calls = []; let options, revoked;
  const google = { accounts: { oauth2: { initTokenClient(o) { options = o; return { requestAccessToken() {} }; }, hasGrantedAllScopes: () => true, revoke(t) { revoked = t; } } } };
  const window = { google, ATHubDriveConfig: { clientId: 'test-client' }, addEventListener() {} };
  const fetch = async (url, opts) => {
    calls.push({url, opts});
    const u = new URL(url);
    if (denied) return { status: 403, ok: false };
    let body;
    if (u.pathname.endsWith('/files')) {
      const q = u.searchParams.get('q');
      if (q.includes(ROOT)) body = u.searchParams.has('pageToken') ? { files: [{ id: 'sub', mimeType: 'application/vnd.google-apps.folder' }] } : { files: [{ id: MASTER }], nextPageToken: 'next' };
      else body = { files: [{ id: V5 }, { id: V6 }] };
    } else if (u.searchParams.get('alt') === 'media') {
      body = u.pathname.endsWith(MASTER) ? { central_source: { folder_id: ROOT }, main_version: { version: changedMain ? 'V6' : 'V5', file_id: V5 }, policy: { automatic_promotion: false, activation_requires_explicit_approval_by: 'Alexander Thiel' }, working_versions: [{ version: 'V6', file_id: V6, status: 'supplement_only_not_active_main' }] } : '# Private book';
    } else body = { name: 'Private filename <script>', mimeType: 'text/markdown', trashed: false };
    return { status: 200, ok: true, json: async () => body, text: async () => body };
  };
  const context = { window, document, google, fetch, URLSearchParams, Date, setTimeout: () => 1, clearTimeout() {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../meisterbuch-cloud.js'), 'utf8'), context);
  return { elements, calls, async connect() { elements.get('meisterbuch-connect').events.click(); await options.callback({ access_token: 'private-test-token', expires_in: 3600 }); }, disconnect() { elements.get('meisterbuch-disconnect').events.click(); }, get revoked() { return revoked; } };
}
test('reads paginated subtree and both editions with authenticated no-store GETs', async () => {
  const app = setup(); await app.connect();
  assert.match(app.elements.get('meisterbuch-status').textContent, /Zugriff geprüft/);
  assert.equal(app.elements.get('meisterbuch-files').children.length, 3);
  assert.ok(app.calls.some(c => c.url.includes('pageToken=next')));
  for (const { opts } of app.calls) { assert.equal(opts.cache, 'no-store'); assert.equal(opts.headers.Authorization, 'Bearer private-test-token'); assert.equal(opts.method, undefined); }
  app.disconnect(); assert.equal(app.revoked, 'private-test-token'); assert.equal(app.elements.get('meisterbuch-files').children.length, 0);
});
test('rejects changed main version before reading book contents', async () => {
  const app = setup({ changedMain: true }); await app.connect();
  assert.match(app.elements.get('meisterbuch-status').textContent, /ausdrücklich freigeben/);
  assert.equal(app.elements.get('meisterbuch-files').children.length, 0);
  assert.ok(!app.calls.some(c => c.url.includes(V5 + '?alt=media')));
});
test('reports missing Drive permissions without showing stale success', async () => {
  const app = setup({ denied: true }); await app.connect();
  assert.match(app.elements.get('meisterbuch-status').textContent, /Leserechte fehlen/);
  assert.equal(app.elements.get('meisterbuch-files').children.length, 0);
});
test('service worker bypasses external and authenticated private requests', () => {
  const handlers = {}; let handled = false;
  vm.runInNewContext(fs.readFileSync(require.resolve('../sw.js'), 'utf8'), { self: { location: { origin: 'https://hub.example' }, addEventListener(n, f) { handlers[n] = f; } }, URL });
  for (const request of [{ url: 'https://www.googleapis.com/drive/v3/files', method: 'GET', headers: new Headers(), cache: 'default' }, { url: 'https://hub.example/private', method: 'GET', headers: new Headers({Authorization: 'Bearer test'}), cache: 'default' }, { url: 'https://hub.example/private', method: 'GET', headers: new Headers(), cache: 'no-store' }]) handlers.fetch({request, respondWith() { handled = true; }});
  assert.equal(handled, false);
});
