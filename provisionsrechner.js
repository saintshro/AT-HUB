(() => {
'use strict';
let groups=[];
const $=id=>document.getElementById(id), euro=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(n), percent=n=>n.toLocaleString('de-DE',{minimumFractionDigits:4,maximumFractionDigits:4})+' %';
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function parseAmount(s){s=s.trim().replace(/€/g,'').replace(/\s/g,'');if(s.includes(',')){if(!/^-?(?:\d+|\d{1,3}(?:\.\d{3})*),\d{1,2}$/.test(s))return NaN;s=s.replace(/\./g,'').replace(',','.');}else if(/^-?\d{1,3}(?:\.\d{3})+$/.test(s)){s=s.replace(/\./g,'');}else if(!/^-?\d+(?:\.\d{1,2})?$/.test(s))return NaN;return Number(s);}
function commissionCents(amount,rate){const scaled=BigInt(Math.round(amount*100))*BigInt(Math.round(rate*10000));return Number((scaled+500000n)/1000000n);}
let positions=[];
function cell(tr,text){const td=document.createElement('td');td.textContent=text;tr.append(td);return td;}
function options(){const old=$('group').value, q=normalize($('search').value);$('group').replaceChildren();groups.filter(g=>normalize(g[0]+' '+g[1]).includes(q)).forEach(g=>{const o=document.createElement('option');o.value=g[0];o.textContent=g[0]+' · '+g[1];$('group').append(o);});if([...$('group').options].some(o=>o.value===old))$('group').value=old;preview();}
function selected(){return groups.find(g=>String(g[0])===$('group').value);}
function preview(){const g=selected(),v=parseAmount($('value').value);$('rate').textContent=g?percent(g[3]):'–';$('preview').textContent=g&&Number.isFinite(v)&&v>=0?euro(commissionCents(v,g[3])/100):'–';}
function render(){const body=$('rows');body.replaceChildren();let v=0,c=0;positions.forEach((p,i)=>{const tr=document.createElement('tr');cell(tr,p.g[0]+' · '+p.g[1]);cell(tr,euro(p.v));cell(tr,percent(p.g[3]));cell(tr,euro(p.c/100));const b=document.createElement('button');b.textContent='Entfernen';b.setAttribute('aria-label','Position '+(i+1)+' entfernen');b.onclick=()=>{positions.splice(i,1);render();};cell(tr,'').append(b);body.append(tr);v+=Math.round(p.v*100);c+=p.c;});$('sumValue').textContent=euro(v/100);$('total').textContent=euro(c/100);}
$('search').oninput=options;$('group').onchange=preview;$('value').oninput=preview;$('add').onclick=()=>{const g=selected(),v=parseAmount($('value').value);if(!g||!Number.isFinite(v)||v<0||v>1e9){$('error').textContent='Bitte Warengruppe und gültigen Warenwert zwischen 0 und 1.000.000.000 € eingeben.';return;}$('error').textContent='';positions.push({g,v,c:commissionCents(v,g[3])});render();$('value').value='';preview();};$('clear').onclick=()=>{if(positions.length&&confirm('Alle erfassten Positionen leeren?')){positions=[];render();}};$('print').onclick=()=>window.print();$('csv').onclick=()=>{const lines=[['Warengruppe','Bezeichnung','Warenwert EUR','Provision %','Provision EUR'],...positions.map(p=>[p.g[0],p.g[1],p.v.toFixed(2).replace('.',','),p.g[3].toFixed(4).replace('.',','),(p.c/100).toFixed(2).replace('.',',')]),['Gesamt','',(positions.reduce((s,p)=>s+Math.round(p.v*100),0)/100).toFixed(2).replace('.',','),'',(positions.reduce((s,p)=>s+p.c,0)/100).toFixed(2).replace('.',',')]];const blob=new Blob(['\ufeff'+lines.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Provisionsberechnung.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};

const FILENAME='AT-HUB-Provisionssaetze.json';
const SCOPE='https://www.googleapis.com/auth/drive.readonly';
const API='https://www.googleapis.com/drive/v3/files';
const MAX=128*1024;
let generation=0;
function validate(data) {
  const validText=(s,max)=>typeof s==='string' && s.trim().length>0 && s.length<=max && !/[\u0000-\u001f\u007f]/.test(s);
  if (!data || data.format!=='athub-provision-v1' || !/^(?:0[1-9]|1[0-2])\/\d{4}$/.test(data.stand) ||
      !validText(data.hinweis,250) || !Array.isArray(data.gruppen) || !data.gruppen.length || data.gruppen.length>500) {
    throw new Error('Das ist keine gültige Satzdatei für den AT HUB.');
  }
  const numbers=new Set();
  for (const row of data.gruppen) {
    if (!Array.isArray(row) || row.length!==4) throw new Error('Ungültiger Eintrag in der Satzdatei.');
    const [id,label,area,rate]=row;
    if (!Number.isSafeInteger(id) || id<1 || id>99999 || numbers.has(id) || !validText(label,150) || !validText(area,60) ||
        /^[\s\uFEFF]*[=+\-@]/.test(label) || !Number.isFinite(rate) || rate<0 || rate>100 ||
        Math.abs(rate*10000-Math.round(rate*10000))>1e-8) throw new Error('Ungültiger Eintrag in der Satzdatei.');
    numbers.add(id);
  }
  return data;
}
function reset() {
  groups=[]; positions=[];
  for(const id of ['search','value','ratesFile']) $(id).value='';
  for(const id of ['error','provisionsgrundlage']) $(id).textContent='';
  $('rates').replaceChildren(); $('group').replaceChildren();
  $('calculator').hidden=true; $('closeRates').hidden=true;
  $('loadDrive').hidden=false; $('loadDrive').disabled=false;
  $('manual').hidden=false;
  preview(); render();
}
function show(data) {
  validate(data);
  reset();
  groups=data.gruppen;
  $('provisionsgrundlage').textContent='Vorlage: '+data.stand+' · '+data.hinweis+' · '+groups.length+' Warengruppen. Vor lohnwirksamer Nutzung bitte die aktuell gültigen Sätze und die Berechnungsbasis prüfen.';
  groups.forEach(g=>{const tr=document.createElement('tr');[g[0],g[1],g[2],percent(g[3])].forEach(t=>cell(tr,t));$('rates').append(tr);});
  $('calculator').hidden=false; $('closeRates').hidden=false; $('loadDrive').hidden=true; $('manual').hidden=true;
  $('accessState').textContent='Provisionssätze geladen.';
  options(); render(); $('search').focus();
}
async function fromDrive(token) {
  const params=new URLSearchParams({q:"name = '"+FILENAME+"' and 'me' in owners and trashed = false",spaces:'drive',pageSize:'10',fields:'nextPageToken,incompleteSearch,files(id,mimeType,size)'});
  const options={cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+token}};
  const list=await fetch(API+'?'+params,options);
  if(!list.ok) throw new Error('Google Drive konnte nicht gelesen werden.');
  const result=await list.json();
  if (result.incompleteSearch || result.nextPageToken || result.files?.length!==1) throw new Error('Die Satzdatei wurde im angemeldeten Konto nicht eindeutig gefunden.');
  const file=result.files[0];
  if (!/^[\w-]+$/.test(file.id) || file.mimeType!=='application/json' || !(Number(file.size)>0 && Number(file.size)<=MAX)) throw new Error('Die Satzdatei hat ein unerwartetes Format.');
  const response=await fetch(API+'/'+encodeURIComponent(file.id)+'?alt=media',options);
  if (!response.ok) throw new Error('Die Satzdatei konnte nicht geladen werden.');
  const raw=await response.text();
  if(raw.length>MAX) throw new Error('Die Satzdatei ist zu groß.');
  return JSON.parse(raw);
}
$('loadDrive').addEventListener('click',()=>{
  const oauth=window.google?.accounts?.oauth2, config=window.ATHubDriveConfig;
  if (!oauth || !config?.clientId) { $('accessState').textContent='Google-Anmeldung noch nicht verfügbar. Bitte erneut versuchen oder die Datei unten öffnen.'; return; }
  const run=++generation;
  $('loadDrive').disabled=true;
  $('accessState').textContent='Mit dem berechtigten Google-Konto verbinden …';
  const fail=(msg)=>{
    if(run!==generation)return;
    $('accessState').textContent=msg+' Du kannst die Satzdatei auch unten öffnen.';
    $('loadDrive').disabled=false;
  };
  try {
    oauth.initTokenClient({client_id:config.clientId,scope:SCOPE,include_granted_scopes:false,
      error_callback:()=>fail('Google-Anmeldung nicht abgeschlossen.'),
      callback:async response=>{
        if(run!==generation)return;
        if(response.error || !response.access_token || !oauth.hasGrantedAllScopes(response,SCOPE)) {fail('Keine Leseberechtigung erteilt.');return;}
        try { const data=await fromDrive(response.access_token); if(run===generation) show(data); }
        catch(error) {fail(error instanceof SyntaxError ? 'Die Satzdatei ist ungültig.' : error.message);}
      }
    }).requestAccessToken({prompt:''});
  } catch { fail('Google-Anmeldung konnte nicht geöffnet werden.'); }
});
$('ratesFile').addEventListener('change',async ev=>{
  const file=ev.target.files[0];
  if(!file)return;
  const run=++generation;
  $('loadDrive').disabled=false;
  try {
    if(file.size>MAX) throw new Error();
    const data=JSON.parse(await file.text());
    if(run===generation)show(data);
  } catch {if(run===generation) { $('accessState').textContent='Keine gültige Satzdatei geladen. Bitte die JSON-Datei aus dem Montageleiterhandbuch auswählen.'; $('ratesFile').value=''; }}
});
function close() {generation++;reset();$('accessState').textContent='Keine Sätze oder Positionen geladen.';}
$('closeRates').addEventListener('click',()=>{if(!positions.length || confirm('Rechner schließen und alle erfassten Positionen löschen?')){close();$('loadDrive').focus();}});
window.addEventListener('pagehide', close);
})();

