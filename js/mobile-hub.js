(() => {
  const page = location.pathname.split('/').pop();
  const work = ['translogistik.html','arbeitszeit.html','bkf.html','mitarbeiter.html','montageleiter.html',
    'personal-einsatz.html','schulungen.html','bewerbung-azubi.html','bewerbung-facharbeiter-quereinsteiger.html',
    'mitarbeitergespraeche.html','provisionsrechner.html','reklamation-miele-kondenswasser.html'];
  const personal = ['privat.html','finanzen.html','kalender.html'];
  const morePages = ['projekte-wissen.html','merkblaetter.html','siggi.html','backup-sicherheit.html','einstellungen-hub.html'];
  const group = work.includes(page) ? 'work' : personal.includes(page) ? 'private' : morePages.includes(page) ? 'more' : '';
  if (!group || !document.querySelector('main')) return;

  const paths = {
    home:'M3 11 12 3l9 8v9h-6v-6H9v6H3Z',
    work:'M3 7h18v13H3Zm5 0V4h8v3M3 12h18m-11 0v3h4v-3',
    private:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
    more:'M5 6h14M5 12h14M5 18h14'
  };
  const make = (name, className = '') => {
    const node = document.createElement(name);
    if (className) node.className = className;
    return node;
  };
  const icon = key => {
    const span = make('span');
    span.setAttribute('aria-hidden','true');
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('focusable','false');
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',paths[key]);
    svg.append(path);
    span.append(svg);
    return span;
  };
  const link = (href,label) => {
    const node = make('a');
    node.href = href;
    node.textContent = label;
    if (href === page) node.setAttribute('aria-current','page');
    return node;
  };

  const brand = link('./','AT HUB');
  brand.className = 'md-brand';
  brand.setAttribute('aria-label','AT HUB Startseite');
  const mark = make('span');
  mark.setAttribute('aria-hidden','true');
  mark.textContent = 'AT';
  brand.prepend(mark);
  const sidebar = document.querySelector('.shell > .sidebar');
  if (sidebar) {
    sidebar.prepend(brand);
  } else {
    const bar = make('header','md-pagebar');
    bar.append(brand);
    document.body.prepend(bar);
  }

  const nav = make('nav','md-nav');
  nav.setAttribute('aria-label','Handy-Navigation');
  for (const [section,href,label] of [
    ['home','./','Start'],['work','translogistik.html','Translogistik'],['private','privat.html','Privat']
  ]) {
    const item = link(href,label);
    item.prepend(icon(section));
    if (section === group && href !== page) item.setAttribute('aria-current','location');
    nav.append(item);
  }
  const more = make('details','md-more');
  if (group === 'more') more.setAttribute('data-section-active','');
  const summary = make('summary');
  summary.append(icon('more'),'Mehr');
  const menu = make('div','md-menu');
  for (const [href,label] of [
    ['projekte-wissen.html','Projekte & Wissen'],['merkblaetter.html','Merkblätter & Pflege'],
    ['siggi.html','Siggi KI'],['backup-sicherheit.html','Backup & Sicherheit'],['einstellungen-hub.html','Einstellungen']
  ]) {
    const item = link(href,label);
    if (page === 'merkblaetter.html' && href === 'projekte-wissen.html') item.classList.add('md-parent-link');
    menu.append(item);
  }
  more.append(summary,menu);
  nav.append(more);
  document.body.append(nav);
  document.body.classList.add('hub-mobile-page');
  if (!sidebar) document.body.classList.add('hub-mobile-standalone');
  if (page === 'finanzen.html') document.body.classList.add('hub-mobile-finance');
  if (page === 'provisionsrechner.html') document.body.classList.add('hub-mobile-provision');
  if (page.startsWith('bewerbung-') || page === 'mitarbeitergespraeche.html')
    document.body.classList.add('hub-mobile-template');

  document.addEventListener('click', event => {
    if (more.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && more.open) {
      more.open = false;
      summary.focus();
    }
  });
  const narrow = matchMedia('(max-width: 720px)');
  narrow.addEventListener('change', event => { if (!event.matches) more.open = false; });
})();
