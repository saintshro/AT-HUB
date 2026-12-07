(() => {
  'use strict';
  const ROOT = '1ZZ5Y48B_pFdhEqqWnCIKOZtTjr_324_J';
  const MASTER = '1fXLJmWgj21_0TfAN3aCO28PIR841qfM_';
  // Changing the active edition requires Alexander Thiel's explicit approval.
  const V5 = '1pm7TrwcZ11FEqlEylhJm1E07S95L62mz';
  const V6 = '1Ea6zzGRZb4XpXzrDGZdTejbpVXqvp1xJ';
  const SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
  const status = document.getElementById('meisterbuch-status');
  const connect = document.getElementById('meisterbuch-connect');
  const disconnect = document.getElementById('meisterbuch-disconnect');
  const files = document.getElementById('meisterbuch-files');
  let token = '', expires = 0, generation = 0, expiryTimer;
  function clear() {
    generation++;
    token = ''; expires = 0; clearTimeout(expiryTimer);
    files.replaceChildren(); disconnect.disabled = true;
    status.textContent = 'Nicht verbunden. Die Dateien bleiben privat in Google Drive.';
  }
  async function api(path, session) {
    if (!token || Date.now() >= expires || session !== generation) throw new Error('Bitte erneut mit Google verbinden.');
    const response = await fetch('https://www.googleapis.com/drive/v3/' + path, {
      headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', credentials: 'omit'
    });
    if (session !== generation) throw new Error('Verbindung beendet.');
    if (response.status === 401) { clear(); throw new Error('Google-Anmeldung abgelaufen. Bitte erneut verbinden.'); }
    if (response.status === 403) throw new Error('Leserechte fehlen. Bitte Ordnerfreigabe und Google-Zustimmung prüfen.');
    if (!response.ok) throw new Error('Drive-Zugriff fehlgeschlagen (HTTP ' + response.status + ').');
    return response;
  }
  async function metadata(id, session) {
    return (await api('files/' + encodeURIComponent(id) + '?fields=id,name,mimeType,parents,trashed&supportsAllDrives=true', session)).json();
  }
  async function scan(session) {
    const queue = [ROOT], seen = new Set(), found = new Set();
    while (queue.length) {
      const folder = queue.shift();
      if (seen.has(folder)) continue;
      seen.add(folder);
      let page;
      do {
        const params = new URLSearchParams({ q: "'" + folder + "' in parents and trashed=false", fields: 'nextPageToken,incompleteSearch,files(id,mimeType)', pageSize: '100', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' });
        if (page) params.set('pageToken', page);
        const data = await (await api('files?' + params, session)).json();
        if (data.incompleteSearch) throw new Error('Google meldet eine unvollständige Ordnersuche.');
        for (const file of data.files || []) {
          found.add(file.id);
          if (file.mimeType === 'application/vnd.google-apps.folder') queue.push(file.id);
        }
        page = data.nextPageToken;
      } while (page);
    }
    return { found, folders: seen.size };
  }
  async function check(session) {
    files.replaceChildren();
    status.textContent = 'Prüfe Masterdatei, V5, V6 und Unterordner …';
    const tree = await scan(session);
    for (const id of [MASTER, V5, V6]) if (!tree.found.has(id)) throw new Error('Eine erforderliche Meisterbuchdatei fehlt im zentralen Ordner.');
    const master = await (await api('files/' + MASTER + '?alt=media', session)).json();
    if (master.central_source?.folder_id !== ROOT || master.main_version?.version !== 'V5' || master.main_version?.file_id !== V5 || master.policy?.automatic_promotion !== false || master.policy?.activation_requires_explicit_approval_by !== 'Alexander Thiel') throw new Error('Masterdatei weicht von der freigegebenen V5-Steuerung ab. Alexander Thiel muss eine Änderung ausdrücklich freigeben.');
    if (!master.working_versions?.some(v => v.version === 'V6' && v.file_id === V6 && v.status === 'supplement_only_not_active_main')) throw new Error('V6 ist nicht als separater Ergänzungsstand eingetragen.');
    const entries = [];
    for (const [id, label] of [[MASTER, 'Steuerungsdatei'], [V5, 'Verbindliche Hauptfassung V5'], [V6, 'V6-Ergänzungen · separater Bearbeitungsstand']]) {
      const meta = await metadata(id, session);
      if (meta.trashed) throw new Error('Eine erforderliche Datei liegt im Papierkorb.');
      if (id !== MASTER) {
        if (meta.mimeType !== 'text/markdown') throw new Error('Unerwartetes Dateiformat der Buchfassung.');
        const text = await (await api('files/' + id + '?alt=media', session)).text();
        if (!text.trim()) throw new Error('Eine Buchdatei ist leer.');
      }
      entries.push({ id, label, name: meta.name });
    }
    if (session !== generation) return;
    for (const entry of entries) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = 'https://drive.google.com/file/d/' + entry.id + '/view';
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = entry.label + ': ' + entry.name;
      li.append(a); files.append(li);
    }
    status.textContent = 'Zugriff geprüft: V5 und V6 lesbar, ' + tree.folders + ' Ordner einschließlich Hauptordner durchsucht. V5 bleibt verbindlich.';
  }
  connect.addEventListener('click', () => {
    if (!window.google?.accounts?.oauth2) { status.textContent = 'Google-Anmeldung noch nicht geladen. Bitte Verbindung prüfen und erneut versuchen.'; return; }
    clear();
    const session = generation;
    connect.disabled = true;
    const fail = message => { if (session === generation) { clear(); status.textContent = message; } connect.disabled = false; };
    const client = google.accounts.oauth2.initTokenClient({
      client_id: window.ATHubDriveConfig.clientId, scope: SCOPE, include_granted_scopes: false,
      error_callback: () => fail('Google-Anmeldung abgebrochen oder Fenster blockiert. Bitte erneut versuchen.'),
      callback: async response => {
        if (session !== generation) return;
        if (response.error || !response.access_token || !google.accounts.oauth2.hasGrantedAllScopes(response, SCOPE)) { fail('Google-Leserechte wurden nicht erteilt.'); return; }
        token = response.access_token; expires = Date.now() + Number(response.expires_in || 3600) * 1000;
        expiryTimer = setTimeout(clear, Math.max(0, expires - Date.now()));
        disconnect.disabled = false;
        try { await check(session); } catch (error) { fail(error.message); }
        finally { connect.disabled = false; }
      }
    });
    try { client.requestAccessToken({ prompt: 'consent' }); } catch { fail('Google-Anmeldung konnte nicht geöffnet werden.'); }
  });
  disconnect.addEventListener('click', () => {
    const previous = token; clear();
    if (previous) google.accounts.oauth2.revoke(previous, () => {});
  });
  window.addEventListener('pagehide', clear);
})();
