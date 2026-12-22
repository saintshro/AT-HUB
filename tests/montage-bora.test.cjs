const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const readIndex=f=>JSON.parse(read(f));
const rows=readIndex('montage-index.json').filter(x=>x.hersteller==='BORA');
test('BORA keeps original manuals, model editions, cut-out data and private legacy planning apart',()=>{
 assert.equal(rows.filter(x=>x.typ==='Montageanleitung').length,38);
 for(const row of rows.filter(x=>x.typ==='Montageanleitung')){
  assert.equal(new URL(row.url).hostname,'www.bora.com');
  assert.match(row.downloads[0].url,/\.pdf(?:#page=\d+)?$/);
  for(const d of row.downloads)assert.equal(new URL(d.url).hostname,'www.bora.com');
 }
 const classic=rows.find(x=>x.modell==='Classic 2.0 – System');
 assert.match(classic.downloads[1].url,/cut-out-dimensions/);
 assert.notEqual(classic.downloads[0].url,classic.downloads[1].url);
 const old=rows.find(x=>x.modell.includes('2015'));
 assert.equal(old.typ,'Historische Planungsunterlage');
 assert.equal(new URL(old.url).pathname,'/drive/u/0/search');
 assert.equal(old.downloads,undefined);
 assert.ok(rows.filter(x=>x.typ==='Hersteller-Download').every(x=>x.downloads.length===0));
 assert.match(read('projekte-wissen.html'),/id="bora-montage"[\s\S]+?\?q=BORA#montagebibliothek/);
});
function el(){
 return {children:[],textContent:'',value:'',classList:{add(){},remove(){}},get childElementCount(){return this.children.length;},append(...vals){this.children.push(...vals);},replaceChildren(){this.children=[];},addEventListener(){}};
}
async function search(q){
 const out=el(),status=el(),map={'input':el(),'select':el(),'[data-results]':out,'[role=status]':status,'form':el()};
 const location=new URL('https://example.test/AT-HUB/projekte-wissen.html?q='+encodeURIComponent(q));
 vm.runInNewContext(read('montage-search.js'),{document:{querySelector:()=>({dataset:{montageSearch:'full'},querySelector:s=>map[s]}),createElement:()=>el(),head:el()},URL,URLSearchParams,location,
 fetch:async f=>({ok:true,json:async()=>readIndex(f)})});
 await new Promise(setImmediate);return {out,status};
}
test('BORA search finds the correct generation and provides the matched installation chapter',async ()=>{
 for(const [code,label,page] of [['PUXA2R','X Pure (2024)',33],['PURSU2','S Pure (2025)',33],['BHU','Basic – Hyper-Kochfeld',26]]){
  const {out,status}=await search('BORA '+code);
  assert.match(status.textContent,/^1 Treffer/);
  assert.ok(out.children[1].children[0].textContent.includes(label));
  assert.ok(out.children[2].children.some(x=>x.href.endsWith('#page='+page)));
 }
});
