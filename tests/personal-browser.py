import json, threading, http.server, functools
from pathlib import Path
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1])))
threading.Thread(target=server.serve_forever,daemon=True).start()
master='1WYgh2XPyrQJ1USoEV56LZhsAKcF9AzQmntwdfik943Y'
tabs=['Boxen','Fahrzeuge','Anhaenger','Zuordnungen','Gespraeche','Einschaetzung','Kriterien','Leitfaden','Azubi_Katalog','Ausbildung','Quellen','Import_506_Personal','Import_604_Personal','Import_506_Stamm','Import_604_Stamm','Aktuell_506_Stamm','Aktuell_604_Stamm','Import_BKF_20261208']
book={
'Boxen':[['Box_ID','Gruppe','Stammgebiet','Status'],['B1','G1','Testgebiet','ZU_PRUEFEN']],
'Zuordnungen':[['Zuordnung_ID','Personalnummer','Box_ID','Rolle','Status'],['H1','00123456','B1','Erstmonteur','VORSCHLAG'],['OLD','00123456','B1','Erstmonteur','BEENDET']],
'Fahrzeuge':[['Fahrzeug_ID','Typ','Status'],['F1','Transporter','ZU_PRUEFEN']],
'Kriterien':[['Kriterium_ID','Kriterium'],['K1','Testkriterium']],
'Azubi_Katalog':[['Taetigkeit_ID','Taetigkeit','Fachpruefung'],['AZ1','Testtätigkeit','OFFEN']],
'Leitfaden':[['Art','Phase','Frage_oder_Arbeitsschritt'],['Entwicklung','Einstieg','Wie läuft die Arbeit?']],
'Quellen':[['Quelle_ID','Thema','Pruefstatus'],['Q1','Testquelle','OFFEN']]
}
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for width in [390,1280]:
   page=browser.new_page(viewport={'width':width,'height':900})
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.add_init_script('''window.google={accounts:{oauth2:{initTokenClient(o){return {requestAccessToken(){o.callback({access_token:'TEST',expires_in:3600})}}},hasGrantedAllScopes(){return true},revoke(t,cb){cb()}}}};''')
   page.route('https://accounts.google.com/**',lambda r:r.abort())
   def route(r):
    url=r.request.url
    assert r.request.headers.get('authorization')=='Bearer TEST'
    if '/values:batchGet?' in url: body={'valueRanges':[{'values':book.get(t,[])} for t in tabs]}
    elif '/values/' in url: body={'values':[['Personalnummer','Vorname','Nachname','Beschäftigungsstatus (V4)'],['00123456','Test <script>','Person','AKTIV']]}
    elif master in url: body={'sheets':[{'properties':{'title':'Mitarbeiter_Master','gridProperties':{'rowCount':100,'columnCount':53}}}]}
    else: body={'sheets':[{'properties':{'title':t,'gridProperties':{'rowCount':300,'columnCount':26}}} for t in tabs]}
    r.fulfill(json=body)
   page.route('https://sheets.googleapis.com/**',route)
   page.goto(f'http://127.0.0.1:{server.server_port}/personal-einsatz.html')
   assert page.locator('#personal-private').is_hidden()
   page.locator('#personal-connect').click()
   page.get_by_text('Geschützte Daten geladen.',exact=False).wait_for()
   assert '1 eindeutige Mitarbeiter' in page.locator('#personal-summary').inner_text()
   assert '0 aktuell bestätigte' in page.locator('#personal-summary').inner_text()
   assert 'Quellenzuordnung' in page.locator('#personal-tables').inner_text()
   assert page.get_by_text('Nicht aktuell / nicht bestätigt',exact=True).count()==0
   page.locator('#personal-history').check()
   assert page.get_by_text('Nicht aktuell / nicht bestätigt',exact=True).count()==1
   page.locator('#personal-history').uncheck()
   assert page.get_by_text('Archiv: 506 - Personal.xlsx · 0 Quellzeilen anzeigen',exact=True).count()==1
   page.locator('#personal-group').select_option('604')
   assert page.get_by_text('Archiv: 506 - Personal.xlsx · 0 Quellzeilen anzeigen',exact=True).count()==0
   page.locator('#personal-group').select_option('')
   page.locator('#personal-person').select_option('00123456')
   assert 'Test <script>' in page.locator('#personal-tables').inner_text()
   assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   assert page.evaluate('localStorage.length')==0
   page.locator('#personal-disconnect').click()
   assert page.locator('#personal-private').is_hidden()
   assert page.locator('#personal-tables').inner_text()==''
   assert not errors,errors
   page.close()
   print('Browser passed:',width,'px; synthetic OAuth, read, join, filter, safe text, disconnect, no local storage.')
  # A denied request must clear all data and explain the failure.
  page=browser.new_page()
  page.add_init_script('''window.google={accounts:{oauth2:{initTokenClient(o){return {requestAccessToken(){o.callback({access_token:'TEST',expires_in:3600})}}},hasGrantedAllScopes(){return true}}}};''')
  page.route('https://accounts.google.com/**',lambda r:r.abort())
  page.route('https://sheets.googleapis.com/**',lambda r:r.fulfill(status=403,json={'error':{}}))
  page.goto(f'http://127.0.0.1:{server.server_port}/personal-einsatz.html')
  page.locator('#personal-connect').click()
  page.get_by_text('Kein Zugriff auf eine Arbeitsmappe.',exact=False).wait_for()
  assert page.locator('#personal-private').is_hidden()
  print('Denied-access browser test passed.')
  browser.close()
finally:server.shutdown()
