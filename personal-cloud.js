(() => {
  'use strict';
  const MASTER = '1WYgh2XPyrQJ1USoEV56LZhsAKcF9AzQmntwdfik943Y';
  const WORK = '1CF5GXHi3hWqbLua4jQd2osGlKMkMnoEQlzBWEAxa_78';
  const scope = 'https://www.googleapis.com/auth/spreadsheets.readonly';
  const tabs = ['Boxen','Fahrzeuge','Anhaenger','Zuordnungen','Gespraeche','Einschaetzung','Kriterien','Leitfaden','Azubi_Katalog','Ausbildung','Quellen','Import_506_Personal','Import_604_Personal','Import_506_Stamm','Import_604_Stamm','Aktuell_506_Stamm','Aktuell_604_Stamm','Import_BKF_20261208'];
  const sourceNames = {Aktuell_506_Stamm:'Stamm 506 aktuell.xls · Stand 08.12.2026',Aktuell_604_Stamm:'Stamm 604 aktuell.xls · Stand 08.12.2026',Import_BKF_20261208:'Statustabelle Monteure.xlsx · Upload 08.12.2026',Import_506_Personal:'Archiv: 506 - Personal.xlsx',Import_604_Personal:'Archiv: 604 - Personal.xlsx',Import_506_Stamm:'Archiv: Stamm Gruppe 506.xls',Import_604_Stamm:'Archiv: Stamm Gruppe 604.xls'};
  const $ = id => document.getElementById(id);
  const core = window.ATHubPersonalCore;
  let token = '', generation = 0, timer, state, data;
  function clear() {
    generation++; token = ''; clearTimeout(timer); state = data = null;
    $('personal-private').hidden = true;
    $('personal-person').replaceChildren();
    $('personal-group').value=''; $('personal-history').checked=false;
    $('personal-tables').replaceChildren();
    $('personal-sources').replaceChildren();
    $('personal-issues').replaceChildren();
    $('personal-summary').textContent = '';
    $('personal-disconnect').disabled = true;
    $('personal-status').textContent = 'Nicht verbunden. Personen- und Arbeitsdaten werden erst nach deiner Anmeldung geladen.';
  }
  async function get(url, session) {
    if (!token || session !== generation) throw new Error('Bitte neu verbinden.');
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', credentials: 'omit' });
    if (session !== generation) throw new Error('Verbindung beendet.');
    if (!response.ok) throw new Error(response.status === 401 ? 'Google-Anmeldung abgelaufen. Bitte erneut verbinden.' : response.status === 403 ? 'Kein Zugriff auf eine Arbeitsmappe. Bitte das berechtigte Google-Konto verwenden.' : 'Google meldet HTTP ' + response.status);
    return response.json();
  }
  function table(title, rows, columns, parent) {
    const section = document.createElement('section'); section.className = 'panel';
    const h = document.createElement('h2'); h.textContent = title; section.append(h);
    if (!rows.length) { const p = document.createElement('p'); p.textContent = 'Noch keine Einträge für diese Auswahl.'; section.append(p); parent.append(section); return; }
    const wrap = document.createElement('div'); wrap.className = 'personal-table-scroll';
    const table = document.createElement('table'), head = document.createElement('thead'), tr = document.createElement('tr');
    columns.forEach(([key,label]) => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = label || key; tr.append(th); });
    head.append(tr); table.append(head);
    const body = document.createElement('tbody');
    rows.forEach(row => { const r = document.createElement('tr'); columns.forEach(([key]) => { const cell = document.createElement('td'); cell.textContent = row[key] || '—'; r.append(cell); }); body.append(r); });
    table.append(body); wrap.append(table); section.append(wrap); parent.append(section);
  }
  function render() {
    if (!state) return;
    const person = $('personal-person').value;
    const group = $('personal-group').value;
    const showHistory = $('personal-history').checked;
    const compareGroupBox=(a,b)=>String(a.Gruppe||'').localeCompare(String(b.Gruppe||''),'de',{numeric:true}) || String(a.Box_ID||'').localeCompare(String(b.Box_ID||''),'de',{numeric:true});
    const inGroup = row => !group || state.boxes.get(row.Box_ID)?.Gruppe === group;
    const target = $('personal-tables'); target.replaceChildren();
    const sourceTarget=$('personal-sources');sourceTarget.replaceChildren();
    const filter = rows => (rows || []).filter(r => !person || core.id(r.Personalnummer) === person);
    const joined = state.assignments.filter(r => (!person || r.employeeId === person) && inGroup(r) && (showHistory || r.Status !== 'BEENDET')).map(r => ({...r, Gruppe:state.boxes.get(r.Box_ID)?.Gruppe||'', Person: r.employee ? [r.employee.Nachname,r.employee.Vorname].filter(Boolean).join(', ') : 'Nicht eindeutig zugeordnet', Anzeige: (r.reason || (r.current ? 'Besetzung aktuell bestätigt (keine Einsatzfreigabe)' : r.Status === 'VORSCHLAG' ? 'Quellenzuordnung – noch zu prüfen' : 'Nicht aktuell / nicht bestätigt'))+(r.resourceWarning?' · '+r.resourceWarning:'')})).sort((a,b)=>compareGroupBox(a,b)||a.Rolle.localeCompare(b.Rolle,'de')||a.employeeId.localeCompare(b.employeeId));
    table('Boxenbesatzungen', joined, [['Gruppe'],['Box_ID','Box'],['Person','Name'],['employeeId','Personalnummer'],['Rolle'],['Fahrzeug_ID','Fahrzeug'],['Anhaenger_ID','Anhänger'],['Gueltig_ab','Von'],['Gueltig_bis','Bis'],['Anzeige','Prüfstatus'],['Nachweis','Quelle / Hinweis']], target);
    const boxView=(data.Boxen||[]).filter(b=>!group||b.Gruppe===group).map(b=>{
      const linked=joined.filter(a=>a.Box_ID===b.Box_ID && a.Status!=='BEENDET');
      const label=a=>a.Person+' ('+a.employeeId+')';
      return {...b,Monteur_1:linked.filter(a=>a.Rolle==='Erstmonteur').map(label).join(', '),Monteur_2:linked.filter(a=>a.Rolle==='Zweitmonteur').map(label).join(', '),Fahrzeuge:[...new Set(linked.map(a=>state.vehicles.get(a.Fahrzeug_ID)?.Kennzeichen||'').filter(Boolean))].join(', '),Anhaenger:[...new Set(linked.map(a=>state.trailers.get(a.Anhaenger_ID)?.Kennzeichen||'').filter(Boolean))].join(', ')};
    }).sort(compareGroupBox);
    table('Boxenübersicht mit Besetzung',boxView,[['Gruppe'],['Box_ID','Box'],['Monteur_1','Monteur 1 / Erstmonteur'],['Monteur_2','Monteur 2 / Zweitmonteur'],['Fahrzeuge','Fahrzeug laut Zuordnung'],['Anhaenger','Anhänger laut Zuordnung'],['Hauptauslieferbereich','Hauptauslieferbereich'],['Nebenauslieferbereich','Nebenauslieferbereich'],['Boxtelefon','Boxtelefon'],['Status'],['Quelle','Quelle / Bemerkung']],target);
    table('Fahrzeuge',data.Fahrzeuge,[['Fahrzeug_ID','ID'],['Kennzeichen'],['Typ'],['zGM_kg','zGM kg'],['Status']],target);
    table('Anhänger',data.Anhaenger,[['Anhaenger_ID','ID'],['Kennzeichen'],['Bauart'],['zGM_kg','zGM kg'],['Status']],target);
    table('Gespräche und nächste Schritte',filter(data.Gespraeche),[['Personalnummer'],['Art'],['Termin'],['Entwicklungsziel','Ziel'],['Massnahme','Maßnahme'],['Unterstuetzung','Unterstützung'],['Nachtermin'],['Status']],target);
    table('Selbst- und Fremdeinschätzung',filter(data.Einschaetzung),[['Personalnummer'],['Zeitraum'],['Kriterium_ID','Kriterium'],['Selbst_1_bis_4','Selbst'],['Fremd_1_bis_4','Fremd'],['Beobachtungsbeleg','Beobachtung'],['Gespraechsergebnis','Gesprächsergebnis']],target);
    table('Ausbildungsfortschritt',filter(data.Ausbildung),[['Personalnummer'],['Taetigkeit_ID','Tätigkeit'],['Datum'],['Unterstuetzungsgrad','Unterstützung'],['Naechster_Schritt','Nächster Schritt'],['Betreuer'],['Betriebliche_Freigabe','Betrieblicher Status']],target);
    table('Gemeinsame Entwicklungskriterien',data.Kriterien,[['Kriterium_ID','ID'],['Kriterium'],['Beobachtungsanker','Beobachtungsanker'],['Skala']],target);
    table('Gesprächsleitfäden einschließlich Bewerbungsgespräch',data.Leitfaden,[['Art'],['Phase'],['Frage_oder_Arbeitsschritt','Frage / Schritt'],['Dokumentation']],target);
    table('Azubi-Lernkatalog: Voraussetzungen und Grenzen',data.Azubi_Katalog,[['Taetigkeit_ID','ID'],['Bereich'],['Taetigkeit','Tätigkeit'],['Voraussetzung'],['Befugnis_Grenze','Befugnis / Grenze'],['Lernnachweis'],['Fachpruefung','Fachprüfung']],target);
    for(const [tab,title] of Object.entries(sourceNames)) {
      if(group && /_(506|604)_/.test(tab) && !tab.includes(group))continue;
      const rows=data[tab]||[];
      const details=document.createElement('details');details.className='panel';
      const summary=document.createElement('summary');summary.textContent=title+' · '+rows.length+' Quellzeilen anzeigen';details.append(summary);
      table('Gelieferte Quellliste (Format vereinheitlicht)',rows,Object.keys(rows[0]||{}).map(k=>[k,k]),details);sourceTarget.append(details);
    }
    table('Quellen und offene Prüfungen',data.Quellen,[['Quelle_ID','ID'],['Thema'],['Stand'],['Pruefstatus','Prüfstatus'],['Naechste_Pruefung','Nächste Prüfung'],['Grenze']],target);
  }
  async function load(session) {
    $('personal-status').textContent = 'Lese Mitarbeiter-Master und geschützte Arbeitsmappe …';
    const masterMeta = await get(`https://sheets.googleapis.com/v4/spreadsheets/${MASTER}?fields=sheets(properties)`,session);
    const workMeta = await get(`https://sheets.googleapis.com/v4/spreadsheets/${WORK}?fields=sheets(properties)`,session);
    function ranges(meta, names) {
      return names.map(name => {
        const p = meta.sheets?.find(s => s.properties.title === name)?.properties;
        if (!p) throw new Error('Erwartetes Tabellenblatt fehlt: ' + name);
        if (p.gridProperties.rowCount > 5000) throw new Error('Datenquelle ist größer als der geprüfte Lesebereich. Bitte Lesemodul erweitern.');
        const columns = Math.min(53, p.gridProperties.columnCount);
        let n=columns, last=''; while(n) { n--; last=String.fromCharCode(65+n%26)+last; n=Math.floor(n/26); }
        return `'${name}'!A1:${last}${p.gridProperties.rowCount}`;
      });
    }
    const masterRange = ranges(masterMeta,['Mitarbeiter_Master'])[0];
    const workRanges = ranges(workMeta,tabs);
    const employeeValues = await get(`https://sheets.googleapis.com/v4/spreadsheets/${MASTER}/values/${encodeURIComponent(masterRange)}`,session);
    const params = new URLSearchParams(); workRanges.forEach(r => params.append('ranges',r));
    const values = await get(`https://sheets.googleapis.com/v4/spreadsheets/${WORK}/values:batchGet?${params}`,session);
    if (session !== generation) return;
    const employeeRows = core.records(employeeValues.values || []);
    if (!employeeRows.length || !Object.hasOwn(employeeRows[0], 'Personalnummer') || !Object.hasOwn(employeeRows[0], 'Vorname')) throw new Error('Mitarbeiter-Master hat nicht die erwartete Struktur.');
    data = Object.fromEntries(tabs.map((name,i) => [name,core.records(values.valueRanges?.[i]?.values || [])]));
    const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
    state = core.build(employeeRows,data,today);
    const all = document.createElement('option'); all.value = ''; all.textContent = 'Alle Mitarbeiter'; $('personal-person').append(all);
    [...state.employees].sort((a,b) => (a[1].Nachname || '').localeCompare(b[1].Nachname || '','de')).forEach(([id,row]) => {
      const option = document.createElement('option'); option.value = id; option.textContent = id + ' · ' + [row.Vorname,row.Nachname].join(' '); $('personal-person').append(option);
    });
    $('personal-summary').textContent = `${state.employees.size} eindeutige Mitarbeiter · ${state.boxes.size} Boxen · ${(data.Import_506_Personal||[]).length+(data.Import_604_Personal||[]).length} Personen in den archivierten Personaldateien · ${state.assignments.filter(r=>r.current).length} aktuell bestätigte Personenzuordnungen · ${state.issues.length} Prüfhinweise`;
    state.issues.forEach(message=>{ const li=document.createElement('li'); li.textContent=message; $('personal-issues').append(li); });
    $('personal-private').hidden=false; render();
    $('personal-status').textContent = 'Geschützte Daten geladen. Historische Vorschläge sind keine aktuelle Einsatzplanung. Stand: ' + new Date().toLocaleString('de-DE',{timeZone:'Europe/Berlin'});
  }
  $('personal-person').addEventListener('change',render);
  $('personal-group').addEventListener('change',render);
  $('personal-history').addEventListener('change',render);
  $('personal-connect').addEventListener('click',()=>{
    if (!window.google?.accounts?.oauth2) { $('personal-status').textContent='Google-Anmeldung noch nicht geladen. Bitte erneut versuchen.'; return; }
    clear(); const session = generation; $('personal-connect').disabled=true;
    const fail = message => { if (session===generation) { clear(); $('personal-status').textContent=message; } $('personal-connect').disabled=false; };
    const client=google.accounts.oauth2.initTokenClient({ client_id:window.ATHubDriveConfig.clientId,scope,include_granted_scopes:false,
      error_callback:()=>fail('Anmeldung abgebrochen oder Fenster blockiert.'),
      callback:async response=>{
        if(session!==generation)return;
        if(response.error || !response.access_token || !google.accounts.oauth2.hasGrantedAllScopes(response,scope)) { fail('Google-Leserechte wurden nicht erteilt.');return; }
        token=response.access_token; timer=setTimeout(clear,Number(response.expires_in || 3600)*1000); $('personal-disconnect').disabled=false;
        try { await load(session); } catch(error) { fail(error.message); } finally { $('personal-connect').disabled=false; }
      }
    });
    try { client.requestAccessToken({prompt:'consent'}); } catch { fail('Anmeldung konnte nicht geöffnet werden.'); }
  });
  $('personal-disconnect').addEventListener('click',()=>{ const previous=token;clear();if(previous)google.accounts.oauth2.revoke(previous,()=>{}); });
  window.addEventListener('pagehide',clear);
})();
