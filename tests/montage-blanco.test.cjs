
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const blanco=JSON.parse(read('montage-blanco.json'));
const core=JSON.parse(read('montage-index.json'));

test('BLANCO index separates product models, variants and original file formats',()=>{
  assert.ok(blanco.length>300);
  assert.ok(core.some(r=>r.hersteller==='BLANCO'&&r.typ==='Montagevideo'));
  const all=blanco.flatMap(r=>[r.url,...r.downloads.map(d=>d.url)]);
  assert.ok(all.every(x=>['https://www.blanco.de','https://cdn.blanco.com'].includes(new URL(x).origin)));
  for(const entry of blanco) for(const [sku,route] of Object.entries(entry.varianteLinks ?? {})) {
    assert.match(route,/^\/[a-z][\w/.-]*\/\d{6}$/);
    assert.equal(route.split('/').pop(),sku);
  }
  const adira=blanco.find(r=>r.artikelnummer==='527586');
  assert.match(adira.varianten,/\b527585\b/);
  assert.ok(adira.downloads.some(d=>d.label.includes('Ausschnittdaten')&&d.url.endsWith('.zip')));
  assert.ok(adira.downloads.some(d=>d.label.includes('Anleitung')&&d.url.endsWith('.pdf')));
  const select=blanco.find(r=>r.artikelnummer==='526204');
  assert.ok(select?.downloads.some(d=>d.url.endsWith('.pdf')&&d.url.includes('SELECT_II')));
  assert.ok(blanco.some(r=>r.artikelnummer==='521472'&&r.modell==='FLEXON II 60/3'));
});
function element(){
 return {children:[],textContent:'',value:'',classList:{add(){},remove(){}},
  get childElementCount(){return this.children.length;},append(...els){this.children.push(...els);},
  replaceChildren(){this.children=[];},addEventListener(){}};
}
async function runSearch(search,failBlanco=false) {
 const input=element(),out=element(),status=element(),select=element(),form=element();
 const identifiers={'input':input,'select':select,'[data-results]':out,'[role=status]':status,'form':form};
 const root={dataset:{montageSearch:'full'},querySelector:selector=>identifiers[selector]};
 const box={document:{querySelector:()=>root,head:element(),createElement:()=>element()},
  URL,URLSearchParams,location:new URL('https://example.test/AT-HUB/projekte-wissen.html?q='+encodeURIComponent(search)),
  fetch:async url=>({ok:!(url==='montage-blanco.json'&&failBlanco),json:async()=>url==='montage-blanco.json'?blanco:url==='montage-index.json'?core:[]})};
 await vm.runInNewContext(read('montage-search.js'),box);
 await new Promise(setImmediate);
 return {out,status};
}
test('HUB search finds variant IDs and labels original ZIP and PDF links separately',async()=>{
 const {out,status}=await runSearch('blanco 527585');
 assert.match(status.textContent,/^1 Treffer/);
 assert.equal(out.children[1].children[0].textContent,'ADIRA 45 S – Spülen');
 assert.match(out.children[1].href,/\/527585$/);
 assert.equal(out.children.length,2,'do not show downloads from a different variant');
 const primary=await runSearch('blanco 527586');
 assert.ok(primary.out.children[2].children.some(c=>c.textContent.includes('ZIP')&&c.href.endsWith('.zip')));
 assert.ok(primary.out.children[2].children.some(c=>c.textContent.includes('PDF')&&c.href.endsWith('.pdf')));
});
test('existing montage index remains usable when separate BLANCO register is unreachable',async()=>{
 const {out,status}=await runSearch('REVEGO',true);
 assert.match(status.textContent,/BLANCO-Register gerade nicht erreichbar/);
 assert.ok(out.children.length>0);
});

