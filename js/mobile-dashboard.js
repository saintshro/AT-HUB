(() => {
  const form = document.querySelector('.md-search form');
  if (!form) return;
  const input = form.elements.q;
  const results = document.querySelector('.md-search-results');
  const more = document.querySelector('.md-more');
  const pages = [
    ['Montageleiter','montageleiter.html','unterweisungen dienstanweisungen dokumente'],
    ['Montagebibliothek','projekte-wissen.html#montagebibliothek','montageanleitungen hersteller modelle'],
    ['BKF-Manager','bkf.html','führerkarte fahrerkarte fristen code 95 module lkw führerschein'],
    ['Arbeitszeit','arbeitszeit.html','arbeitszeitkalender erfassen stunden'],
    ['Mitarbeiter','mitarbeiter.html','teams stammdaten personal'],
    ['Schulungen','schulungen.html','ausbildung unterweisung azubi'],
    ['Merkblätter & Pflege','merkblaetter.html','handzettel reinigung pflege kunden'],
    ['Provisionsrechner','provisionsrechner.html','provision prämie'],
    ['Translogistik','translogistik.html','touren fuhrpark fahrzeuge webfleet'],
    ['Privat','privat.html','reisen familie'],
    ['Finanzcockpit','finanzen.html','finanzen'],
    ['Google Kalender','kalender.html','kalender termine'],
    ['Projekte & Wissen','projekte-wissen.html','meisterbuch meisterschule lernen'],
    ['Siggi KI','siggi.html','assistent chatbot'],
    ['Backup & Sicherheit','backup-sicherheit.html','sicherung backup'],
    ['Einstellungen','einstellungen-hub.html','einstellungen setup']
  ];
  const norm = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
  const matches = text => {
    const terms = norm(text).split(' ').filter(Boolean);
    return terms.length ? pages.filter(([name,,termsForPage]) => {
      const row = norm(name + ' ' + termsForPage);
      return terms.every(term => row.includes(term));
    }).slice(0,5) : [];
  };
  function addResult(text, href){
    const link = document.createElement('a');
    link.textContent = text;
    link.href = href;
    results.append(link);
  }
  const manualSearch = q => 'projekte-wissen.html?q=' + encodeURIComponent(q) + '#montagebibliothek';
  input.addEventListener('input', () => {
    const q = input.value.trim();
    results.replaceChildren();
    results.hidden = !q;
    if (!q) return;
    matches(q).forEach(([name, href]) => addResult(name,href));
    addResult('In der Montagebibliothek suchen ›',manualSearch(q));
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    const exact = pages.find(([name]) => norm(name) === norm(q));
    const suggestions = matches(q);
    location.href = exact?.[1] || (suggestions.length === 1 ? suggestions[0][1] : manualSearch(q));
  });
  document.addEventListener('click', event => {
    if (more?.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && more?.open) {
      more.open = false;
      more.querySelector('summary').focus();
    }
  });
})();
