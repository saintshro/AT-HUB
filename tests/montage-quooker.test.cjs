
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const readIndex=f=>JSON.parse(read(f));
const rows=readIndex('montage-quooker.json');
const byName=n=>rows.find(r=>r.modell===n);
const install=r=>r.downloads.filter(x=>x.url.includes('#page=')).map(x=>Number(new URL(x.url).hash.slice(6)));
test('Quooker index links each tap family to the correct reservoir chapters and CUBE separately',()=>{
  assert.deepEqual(install(byName('Flex Square')),[22,24,26]);
  assert.deepEqual(install(byName('Fusion Round')),[16,18,20]);
  assert.deepEqual(install(byName('Front')),[28,30,32]);
  assert.deepEqual(install(byName('Nordic Round Twintaps')),[10,12,14]);
  assert.deepEqual(install(byName('COMBI+')),[14,20,26,32,34]);
  const cube=byName('CUBE');
  assert.equal(cube.artikelnummer,'51.084.00');
  assert.match(cube.downloads[0].url,/CUBE%202\.0/);
  assert.match(cube.downloads[1].url,/kompatibilitaet$/);
  for(const row of rows)for(const u of [row.url,...row.downloads.map(d=>d.url)]){
    assert.ok(['https://www.quooker.de','https://manuals.quooker.com','https://assets.eu.ctfassets.net'].includes(new URL(u).origin));
  }
});
function el(){
  return {children:[],textContent:'',value:'',classList:{add(){},remove(){}},get childElementCount(){return this.children.length;},append(...vals){this.children.push(...vals);},replaceChildren(){this.children=[];},addEventListener(){}};
}
async function search(q,failQuooker=false) {
  const out=el(),status=el();
  const map={'input':el(),'select':el(),'[data-results]':out,'[role=status]':status,'form':el()};
  const location=new URL('https://example.test/AT-HUB/projekte-wissen.html?q='+encodeURIComponent(q));
  await vm.runInNewContext(read('montage-search.js'),{document:{querySelector:()=>({dataset:{montageSearch:'full'},querySelector:s=>map[s]}),createElement:()=>el(),head:el()},URL,URLSearchParams,location,
    fetch:async f=>({ok:!(f==='montage-quooker.json'&&failQuooker),json:async()=>readIndex(f)})});
  await new Promise(setImmediate);
  return {out,status};
}
test('HUB resolves dotted and undotted Quooker article numbers, and the Cooker spelling',async()=>{
  for(const query of ['21.210.09','2121009','Cooker Flex Square']){
    const {status,out}=await search(query);
    assert.match(status.textContent,/^1 Treffer/);
    assert.match(out.children[1].children[0].textContent,/^Flex Square/);
    assert.equal(out.children[2].children.filter(x=>x.href.includes('#page=')).length,3);
  }
  assert.match(read('projekte-wissen.html'),/id="quooker-montage"[\s\S]+?\?q=Quooker#montagebibliothek/);
});
test('existing BLANCO search still works when Quooker data is unavailable',async()=>{
  const {status,out}=await search('BLANCO 521472',true);
  assert.match(status.textContent,/Quooker-Register gerade nicht erreichbar/);
  assert.match(out.children[1].children[0].textContent,/FLEXON II 60\/3/);
});

