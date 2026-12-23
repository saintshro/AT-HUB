const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Dashboard hält Schnellzugriffe, Mehr-Menü und vorhandene Tagesnotiz bereit', () => {
  const page = read('index.html');
  for (const [file, fragment = ''] of [
    ['montageleiter.html'], ['projekte-wissen.html', '#montagebibliothek'], ['bkf.html'],
    ['arbeitszeit.html'], ['translogistik.html'], ['privat.html'], ['einstellungen-hub.html']
  ]) {
    assert.ok(page.includes('href="' + file + fragment + '"'));
    assert.ok(fs.existsSync(path.join(root, file)));
  }
  for (const id of ['daily-focus', 'dailyFocus', 'saveDailyFocus', 'dateText', 'timeText']) {
    assert.equal(page.split('id="' + id + '"').length, 2, id);
  }
  assert.ok(page.includes('href="#daily-focus"'));
  for (const asset of ['css/mobile-dashboard.css?v=1', 'js/mobile-dashboard.js?v=1']) {
    assert.ok(page.includes(asset));
    assert.ok(read('sw.js').includes(asset));
  }
  assert.match(read('css/mobile-dashboard.css'), /@media\(max-width:720px\)/);
  assert.doesNotMatch(page, /id="hubCalendarFrame"/);
});

function finder() {
  const events = {};
  const elements = [];
  const input = {
    value: '',
    addEventListener(event, callback) { events[event] = callback; }
  };
  const form = {
    elements: { q: input },
    addEventListener(event, callback) { events[event] = callback; }
  };
  const results = {
    hidden: true,
    replaceChildren() { elements.length = 0; },
    append(link) { elements.push(link); }
  };
  const doc = {
    querySelector(selector) {
      return {'.md-search form':form, '.md-search-results':results}[selector];
    },
    createElement() { return {}; },
    addEventListener() {}
  };
  const location = {};
  vm.runInNewContext(read('js/mobile-dashboard.js'), {document:doc,location});
  return {
    result(q) {
      input.value = q;
      events.input();
      return {hidden:results.hidden, links:elements.slice()};
    },
    submit(q) {
      input.value = q;
      events.submit({preventDefault() {}});
      return location.href;
    }
  };
}

test('Mobile Suche findet HUB-Bereiche und leitet Artikelnummern in die Montagebibliothek', () => {
  const f = finder();
  assert.equal(f.result('').hidden,true);
  assert.equal(f.result('Unterweisungen').links[0].href,'montageleiter.html');
  assert.equal(f.result('ArBeItSzEiT').links[0].href,'arbeitszeit.html');
  assert.equal(f.submit('BKF-Manager'),'bkf.html');
  assert.equal(f.submit('526204'),'projekte-wissen.html?q=526204#montagebibliothek');
  assert.equal(f.result(' Miele & Bosch ').links.at(-1).href,'projekte-wissen.html?q=Miele%20%26%20Bosch#montagebibliothek');
});
