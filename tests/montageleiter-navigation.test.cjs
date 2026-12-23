const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const read = p => fs.readFileSync(join(__dirname,'..',p),'utf8');

test('Montageleiter is reachable within Translogistik and all four sections can be opened', () => {
  const page = read('montageleiter.html');
  assert.match(read('translogistik.html'), /href="montageleiter\.html">Montageleiter<\/a>/);
  for (const id of ['unterweisungen','dienstanweisungen','montageanleitungen','dokumente']) {
    assert.match(page,new RegExp('href="#'+id+'"'));
    assert.match(page,new RegExp('<section[^>]*id="'+id+'"'));
  }
  assert.match(read('sw.js'), /'montageleiter\.html'/);
});

test('existing sections stay the single source, and mail documents remain protected', () => {
  const page = read('montageleiter.html');
  const training = read('schulungen.html');
  const refs = [...page.matchAll(/href="https:\/\/at-hub-unterweisungen\.[^/]+\/\?d=([^"]+)"/g)].map(m=>m[1]);
  assert.equal(refs.length,7);
  for(const id of refs) assert.ok(training.includes('id="'+id+'"'),id);
  assert.doesNotMatch(training,/drive\.google\.com/);
  for(const id of refs.filter(id=>id!=='polster-aufmass')) assert.ok(training.includes('?d='+id),id);
  assert.match(page,/projekte-wissen\.html#montagebibliothek/);
  assert.match(page,/drive\.google\.com\/drive\/u\/0\/search\?q=Montageleiter/);
  assert.doesNotMatch(page,/drive\.google\.com\/(?:file\/d|drive\/folders)\//);
  const instructions = page.split('id="dienstanweisungen"')[1].split('</section>')[0];
  assert.match(instructions,/href="https:\/\/at-hub-unterweisungen\.[^/]+\/dienstanweisungen\/">Dienstanweisungen öffnen/);
  assert.doesNotMatch(instructions,/\.docx?|\.pdf|drive\.google\.com|libfile_/i);
});
