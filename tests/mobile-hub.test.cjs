const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.join(__dirname,'..');
const read = f => fs.readFileSync(path.join(root,f),'utf8');

test('Alle aktiven HUB-Seiten laden die gemeinsame mobile Navigation, ohne alte Einstiege zu entfernen', () => {
  const script=read('js/mobile-hub.js');
  const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html') && f!=='index.html');
  for(const page of pages){
    const src=read(page);
    assert.ok(script.includes("'" + page + "'"),page+' mobile category');
    assert.match(src,/href="css\/mobile-hub\.css\?v=2" media="screen"/,page);
    assert.match(src,/src="js\/mobile-hub\.js\?v=1" defer/,page);
    assert.match(src,/<main\b/,page);
    if(src.includes('class="shell"')) assert.match(src,/class="sidebar"/,page);
  }
  assert.match(read('css/mobile-hub.css'),/@media screen and \(max-width:720px\)/);
  assert.match(read('sw.js'),/athub-shell-v1-8-31-desktop-light/);
  assert.match(read('sw.js'),/css\/mobile-hub\.css\?v=2/);
  assert.match(read('sw.js'),/js\/mobile-hub\.js\?v=1/);
});

test('Neues Handy-Menü enthält keine privaten Endpunkte oder Netzwerk-Abfragen', () => {
  const js=read('js/mobile-hub.js');
  assert.doesNotMatch(js,/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  assert.doesNotMatch(js,/\b(fetch|localStorage|sessionStorage|innerHTML|postMessage)\b/);
});

test('Dashboard lädt die helle Desktop-Variante nur auf dem Bildschirm', () => {
  assert.match(read('index.html'),/href="css\/mobile-hub\.css\?v=2" media="screen"/);
  assert.match(read('css/mobile-hub.css'),/@media screen and \(min-width:721px\)/);
  assert.match(read('index.html'),/class="sidebar"/);
});
