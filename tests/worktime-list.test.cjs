const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const read = f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('Monatsliste nutzt nur den vorhandenen Editor und eine reine Anzeigeprojektion', ()=>{
  const page=read('arbeitszeit.html');
  const core=read('arbeitszeit.js');
  const ui=read('arbeitszeit-ui-v1.0.3.js');
  assert.match(page,/id="wtMonthRows"/);
  assert.match(page,/id="wtGridFold"/);
  assert.match(core,/calendar.dispatchEvent\(new CustomEvent\("athub:worktime-month"/);
  assert.match(ui,/addEventListener\("athub:worktime-month"/);
  assert.match(ui,/trigger.click\(\)/);
  assert.doesNotMatch(ui,/\b(fetch|localStorage|syncEntry|updateSection|readWorktimeMaster)\b/);
  assert.match(core,/if \(!entry.date\?\.startsWith\("2026-"\)\) return;/);
  assert.match(page,/2027 ist im HUB eine Ansicht/);
});

test('Steuerfelder bleiben im ursprünglichen Formular, können aber eingeklappt werden', ()=>{
  const p=read('arbeitszeit.html');
  const form=p.split('<form id="wtForm"')[1].split('</form>')[0];
  const fields=['wtStart','wtEnd','wtPause','wtBox','wtDescription','wtSchoolStart','wtSchoolEnd','wtOvernight',
    'wtBusinessTrip','wtTraining','wtCompanyVehicle','wtBreakfastIncluded','wtEmployerAllowance','wtDistanceKm',
    'wtCommuteOneWayKm','wtBusinessKm','wtOvernightPlace','wtTravelRoute'];
  for(const field of fields) assert.equal(form.split('id="'+field+'"').length,2,field);
  assert.match(form,/<details[^>]+id="wtTaxFold"/);
  assert.match(form,/<details[^>]+id="wtExtraFold"/);
});
