const {test}=require('node:test');
const assert=require('node:assert/strict');
const {id,date,records,build}=require('../personal-core.js');
const employee={Personalnummer:'00123456',Vorname:'Test',Nachname:'Person','Beschäftigungsstatus (V4)':'AKTIV'};
const assignment={Zuordnung_ID:'Z1',Personalnummer:'123456',Box_ID:'B1',Rolle:'Erstmonteur',Gueltig_ab:'2026-12-01',Gueltig_bis:'',Status:'BESTAETIGT',Geprueft_von:'Test',Nachweis:'Beleg'};
function run(rows=[assignment],extra={}) {return build([employee],{Boxen:[{Box_ID:'B1',Status:'BESTAETIGT'},{Box_ID:'B2',Status:'BESTAETIGT'}],Zuordnungen:rows,...extra},'2026-12-07');}
test('normalizes historical numeric IDs without dropping leading zeros',()=>{assert.equal(id('123456'),'00123456');assert.equal(id('00123456'),'00123456');assert.equal(id('123456789'),'');assert.equal(id('12a'),'');});
test('validates actual calendar dates',()=>{assert.equal(date('31.02.2026'),'');assert.equal(date('29.02.2024'),'2024-02-29');});
test('historical proposal never becomes a current assignment',()=>assert.equal(run([{...assignment,Status:'VORSCHLAG'}]).assignments[0].current,false));
test('confirmed in-date assignment resolves through employee ID',()=>{const r=run();assert.equal(r.assignments[0].current,true);assert.equal(r.assignments[0].employee,employee);});
test('missing dates, examiner, confirmed box, deleted employee and unknown vehicle fail closed',()=>{
 for(const row of [{...assignment,Gueltig_ab:''},{...assignment,Geprueft_von:''},{...assignment,Fahrzeug_ID:'missing'}]) assert.equal(run([row]).assignments[0].current,false);
 assert.equal(run([assignment],{Boxen:[{Box_ID:'B1',Status:'ZU_PRUEFEN'}]}).assignments[0].current,false);
 const r=build([{...employee,HUB_Geloescht:'TRUE'}],{Boxen:[{Box_ID:'B1',Status:'BESTAETIGT'}],Zuordnungen:[assignment]},'2026-12-07');assert.equal(r.assignments[0].current,false);
});
test('duplicate master IDs block linkage',()=>{const r=build([employee,{...employee}],{Boxen:[{Box_ID:'B1'}],Zuordnungen:[assignment]},'2026-12-07');assert.equal(r.employees.size,0);assert.equal(r.assignments[0].current,false);assert.ok(r.issues.length);});
test('ended and future assignments do not show as current',()=>{for(const r of [{...assignment,Gueltig_ab:'2027-01-01'},{...assignment,Gueltig_bis:'2026-12-06'}])assert.equal(run([r]).assignments[0].current,false);});
test('overlapping employee assignments are blocked, including German dates',()=>{const r=run([assignment,{...assignment,Zuordnung_ID:'Z2',Box_ID:'B2',Gueltig_ab:'02.12.2026'}]);assert.ok(r.assignments.every(a=>!a.current));assert.ok(r.issues.some(i=>i.includes('Überschneidung')));});
test('same vehicle assigned to different boxes causes conflict',()=>{const second={...employee,Personalnummer:'00999999'};const r=build([employee,second],{Boxen:[{Box_ID:'B1',Status:'BESTAETIGT'},{Box_ID:'B2',Status:'BESTAETIGT'}],Fahrzeuge:[{Fahrzeug_ID:'V1',Status:'EINSATZBEREIT'}],Zuordnungen:[{...assignment,Fahrzeug_ID:'V1'},{...assignment,Zuordnung_ID:'Z2',Personalnummer:'999999',Box_ID:'B2',Fahrzeug_ID:'V1'}]},'2026-12-07');assert.ok(r.assignments.every(a=>!a.current));});
test('ratings require known criteria and do not produce an automatic score',()=>{const r=run([],{Einschaetzung:[{Personalnummer:'123456',Kriterium_ID:'missing',Selbst_1_bis_4:'5'}]});assert.ok(r.issues.some(i=>i.includes('Kriterium')));assert.ok(r.issues.some(i=>i.includes('Skala')));assert.equal(r.score,undefined);});
test('duplicate assignment identifiers cannot produce confirmed linkage',()=>{const r=run([assignment,assignment]);assert.equal(r.assignments.length,0);assert.ok(r.issues.length);});
test('blank input rows ignored, duplicate headers rejected',()=>{assert.equal(records([['ID'],[''],['a']]).length,1);assert.throws(()=>records([['ID','ID'],['a','b']]));});
test('current crew relationship stays separate from unverified vehicle readiness',()=>{
 const r=run([{...assignment,Fahrzeug_ID:'V1'}],{Fahrzeuge:[{Fahrzeug_ID:'V1',Status:'ZU_PRUEFEN'}]});
 assert.equal(r.assignments[0].current,true);
 assert.match(r.assignments[0].resourceWarning,/Fahrzeugstatus/);
});
