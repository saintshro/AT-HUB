
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const example={format:'athub-provision-v1',stand:'01/2025',hinweis:'Testdaten',gruppen:[[777,'Testposition','Test',2.5]]};
function harness(fixture=example) {
  function element(tag='') {
    return {tag,value:'',textContent:'',hidden:false,disabled:false,children:[],listeners:{},
      append(...xs){if(tag==='select'&&!this.children.length&&xs.length)this.value=String(xs[0].value);this.children.push(...xs);},
      get options(){return this.children;},replaceChildren(){this.children=[];if(tag==='select')this.value='';},
      setAttribute(){},addEventListener(e,cb){this.listeners[e]=cb;},focus(){},click(){}};
  }
  const doc=new Map();
  const el=id=>{if(!doc.has(id))doc.set(id,element(id==='group'?'select':''));return doc.get(id);};
  el('calculator').hidden=true;
  const calls=[];
  const opts={};
  const window={ATHubDriveConfig:{clientId:'mock'},addEventListener(e,cb){this[e]=cb;},google:{accounts:{oauth2:{
    hasGrantedAllScopes:()=>true,initTokenClient(o){Object.assign(opts,o);return{requestAccessToken(){}};}
  }}}};
  vm.runInNewContext(read('provisionsrechner.js'),{window,document:{getElementById:el,createElement:()=>element()},
    confirm:()=>true,URLSearchParams,fetch:async(url,params)=>{calls.push({url,params});return {ok:true,json:async()=>({files:[{id:'mock-id',mimeType:'application/json',size:'300'}]}),text:async()=>JSON.stringify(fixture)};}});
  return {el,calls,opts,window};
}
async function local(box,data){
  const input=box.el('ratesFile');
  input.files=[{size:1000,text:async()=>JSON.stringify(data)}];
  await input.listeners.change({target:input});
}
test('opens the calculator from the handbook without publishing its internal rates',()=>{
  assert.match(read('projekte-wissen.html'),/id="praemien-verguetung"[\s\S]+?href="provisionsrechner.html"/);
  assert.match(read('provisionsrechner.html'),/id="calculator" hidden/);
  assert.doesNotMatch(read('provisionsrechner.js'),/const groups\s*=\s*\[\s*\[/);
  assert.doesNotMatch(read('provisionsrechner.html'),/drive\.google\.com\/file\/d\//);
});
test('Drive read requires OAuth, loads one private file without caching, and closes cleanly',async()=>{
  const {el,calls,opts,window}=harness();
  assert.equal(calls.length,0);
  el('loadDrive').listeners.click();
  await opts.callback({access_token:'mock-token'});
  assert.equal(calls.length,2);
  assert.match(calls[0].url,/^https:\/\/www\.googleapis\.com\//);
  assert.match(calls[1].url,/mock-id\?alt=media$/);
  for(const {params} of calls){assert.equal(params.cache,'no-store');assert.equal(params.headers.Authorization,'Bearer mock-token');}
  assert.equal(el('calculator').hidden,false);
  el('value').value='1.000,00';el('add').onclick();
  assert.match(el('total').textContent,/^25,00/);
  window.pagehide();
  assert.equal(el('calculator').hidden,true);
  assert.equal(el('rows').children.length,0);
});
test('local fallback checks data, computes and sums rounded positions without network',async()=>{
  const h=harness();
  await local(h,{...example,gruppen:[[2,'=SOMETHING()','Test',3]]});
  assert.equal(h.el('calculator').hidden,true);
  if(process.env.ATHUB_PRIVATE_FIXTURE){
    const data=JSON.parse(fs.readFileSync(process.env.ATHUB_PRIVATE_FIXTURE,'utf8'));
    await local(h,data);h.el('search').value='99';h.el('search').oninput();
    h.el('value').value='1.000,00';h.el('add').onclick();
    assert.match(h.el('total').textContent,/^30,00/);
    h.el('rows').children[0].children[4].children[0].onclick();
  } else {
    await local(h,example);
  }
  h.el('value').value='0,20';h.el('add').onclick();
  h.el('value').value='0,20';h.el('add').onclick();
  assert.match(h.el('total').textContent,/^0,02/);
  assert.equal(h.calls.length,0);
});

