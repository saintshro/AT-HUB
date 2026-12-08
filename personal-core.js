(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ATHubPersonalCore = api;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  'use strict';
  const id = value => {
    const text = String(value ?? '').trim();
    return /^\d{1,8}$/.test(text) ? text.padStart(8, '0') : '';
  };
  function records(values) {
    if (!Array.isArray(values) || !values.length) return [];
    const headers = values[0];
    if (new Set(headers).size !== headers.length) throw new Error('Doppelte Spaltenüberschrift in der Datenquelle.');
    return values.slice(1).filter(row => row.some(v => String(v ?? '').trim())).map(row => Object.fromEntries(headers.map((h, i) => [h, String(row[i] ?? '').trim()])));
  }
  function date(value) {
    const text = String(value || '').trim();
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : text.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, '$3-$2-$1');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const parsed = new Date(iso + 'T12:00:00Z');
    return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === iso ? iso : '';
  }
  function unique(rows, key, label, issues, normalize = value => value) {
    const groups = new Map();
    for (const row of rows) {
      const value = normalize(row[key]);
      if (!value) { issues.push(label + ': fehlender/ungültiger Schlüssel.'); continue; }
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(row);
    }
    const result = new Map();
    for (const [value, entries] of groups) {
      if (entries.length !== 1) issues.push(label + ': doppelter Schlüssel ' + value + '; Verknüpfung gesperrt.');
      else result.set(value, entries[0]);
    }
    return result;
  }
  function build(employeeRows, data, today) {
    if (!date(today)) throw new Error('Ungültiger Prüftag.');
    const issues = [];
    const employees = unique(employeeRows, 'Personalnummer', 'Mitarbeiter', issues, id);
    const boxes = unique(data.Boxen || [], 'Box_ID', 'Box', issues);
    const vehicles = unique(data.Fahrzeuge || [], 'Fahrzeug_ID', 'Fahrzeug', issues);
    const trailers = unique(data.Anhaenger || [], 'Anhaenger_ID', 'Anhänger', issues);
    const tasks = unique(data.Azubi_Katalog || [], 'Taetigkeit_ID', 'Lernkatalog', issues);
    const criteria = unique(data.Kriterien || [], 'Kriterium_ID', 'Kriterium', issues);
    const assignments = [];
    const assignmentIds = unique(data.Zuordnungen || [], 'Zuordnung_ID', 'Zuordnung', issues);
    for (const row of assignmentIds.values()) {
      const employeeId = id(row.Personalnummer), employee = employees.get(employeeId);
      const box = boxes.get(row.Box_ID);
      let reason = '';
      const resourceWarnings=[];
      if (!employee) reason = 'Personalnummer fehlt oder ist im Master nicht eindeutig.';
      else if (!box) reason = 'Box fehlt oder ist nicht eindeutig.';
      else if (row.Fahrzeug_ID && !vehicles.has(row.Fahrzeug_ID)) reason = 'Fahrzeug fehlt oder ist nicht eindeutig.';
      else if (row.Anhaenger_ID && !trailers.has(row.Anhaenger_ID)) reason = 'Anhänger fehlt oder ist nicht eindeutig.';
      const from = date(row.Gueltig_ab), until = row.Gueltig_bis ? date(row.Gueltig_bis) : '';
      if (row.Status === 'BESTAETIGT') {
        if (!from || (row.Gueltig_bis && !until) || (until && until < from)) reason ||= 'Gültigkeitszeitraum fehlt oder ist ungültig.';
        if (!row.Rolle) reason ||= 'Rolle fehlt.';
        if (row.Fahrzeug_ID && vehicles.has(row.Fahrzeug_ID) && vehicles.get(row.Fahrzeug_ID).Status !== 'EINSATZBEREIT') resourceWarnings.push('Fahrzeugstatus noch prüfen');
        if (row.Anhaenger_ID && trailers.has(row.Anhaenger_ID) && trailers.get(row.Anhaenger_ID).Status !== 'EINSATZBEREIT') resourceWarnings.push('Anhängerstatus noch prüfen');
        if (box && box.Status !== 'BESTAETIGT') reason ||= 'Boxenstamm ist noch nicht bestätigt.';
        if (employee && /^(true|ja|1)$/i.test(employee.HUB_Geloescht || '')) reason ||= 'Mitarbeiter ist als gelöscht markiert.';
        if (!row.Geprueft_von || !row.Nachweis) reason ||= 'Prüfer oder Nachweis fehlt.';
        const employment = employee?.['Beschäftigungsstatus (V4)'] || '';
        if (employment && employment !== 'AKTIV') reason ||= 'Beschäftigungsstatus ist nicht AKTIV.';
      }
      const current = row.Status === 'BESTAETIGT' && from && from <= today && (!until || today <= until) && !reason;
      assignments.push({ ...row, employeeId, employee, current: Boolean(current), reason, resourceWarning:resourceWarnings.join('; ') });
      if (reason) issues.push('Zuordnung ' + row.Zuordnung_ID + ': ' + reason);
    }
    // Reject overlapping confirmed assignments, including future intervals.
    for (let i = 0; i < assignments.length; i++) for (let j = i + 1; j < assignments.length; j++) {
      const a = assignments[i], b = assignments[j];
      if (a.Status !== 'BESTAETIGT' || b.Status !== 'BESTAETIGT') continue;
      const overlaps = date(a.Gueltig_ab) && date(b.Gueltig_ab) && date(a.Gueltig_ab) <= (b.Gueltig_bis ? date(b.Gueltig_bis) : '9999-12-31') && date(b.Gueltig_ab) <= (a.Gueltig_bis ? date(a.Gueltig_bis) : '9999-12-31');
      const duplicateRole = a.Box_ID === b.Box_ID && a.Rolle && a.Rolle === b.Rolle && ['Erstmonteur','Zweitmonteur','Fahrer'].includes(a.Rolle);
      const sharedResource = duplicateRole || a.employeeId && a.employeeId === b.employeeId || a.Box_ID === b.Box_ID && (a.Fahrzeug_ID && b.Fahrzeug_ID && a.Fahrzeug_ID !== b.Fahrzeug_ID || a.Anhaenger_ID && b.Anhaenger_ID && a.Anhaenger_ID !== b.Anhaenger_ID) || a.Box_ID !== b.Box_ID && (a.Fahrzeug_ID && a.Fahrzeug_ID === b.Fahrzeug_ID || a.Anhaenger_ID && a.Anhaenger_ID === b.Anhaenger_ID);
      if (overlaps && sharedResource) {
        a.current = b.current = false;
        a.reason = b.reason = 'Zeitlich überschneidende Zuordnung; erst klären.';
        issues.push('Zuordnungen ' + a.Zuordnung_ID + ' / ' + b.Zuordnung_ID + ': Überschneidung.');
      }
    }
    for (const name of ['Gespraeche','Einschaetzung','Ausbildung']) for (const row of data[name] || []) {
      if (!employees.has(id(row.Personalnummer))) issues.push(name + ': Personalnummer fehlt oder ist nicht eindeutig.');
      if (name === 'Ausbildung' && !tasks.has(row.Taetigkeit_ID)) issues.push('Ausbildung: unbekannte Tätigkeit.');
      if (name === 'Einschaetzung') {
        if (!criteria.has(row.Kriterium_ID)) issues.push('Einschätzung: unbekanntes Kriterium.');
        for (const key of ['Selbst_1_bis_4','Fremd_1_bis_4']) if (row[key] && !/^[1-4]$/.test(row[key])) issues.push('Einschätzung: Wert außerhalb der Skala 1–4.');
      }
    }
    return { employees, boxes, vehicles, trailers, assignments, issues };
  }
  return { id, records, date, build };
});
