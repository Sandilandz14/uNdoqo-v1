(async () => {
  const results = document.getElementById('repository-results');
  const status = document.getElementById('repository-status');
  const search = document.getElementById('repository-search');
  const filter = document.getElementById('repository-nation');

  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replaceAll('ǃ', '!').replaceAll('ǁ', '||')
    .replaceAll('ǀ', '|').replace(/['’ʼ]/g, '').trim();

  status.textContent = 'Loading catalogue…';
  let catalogue;
  try {
    const response = await fetch('../data/clan-repository.json');
    if (!response.ok) throw new Error('Could not load the catalogue');
    catalogue = await response.json();
  } catch {
    status.textContent = 'The catalogue could not load. Refresh the page to try again.';
    return;
  }

  const groups = new Map();
  function addFilters(entries, trail = []) {
    for (const entry of entries) {
      const path = [...trail, entry.name];
      if (!trail.length || ['Community', 'Pre-Colonial Ethnic Group'].includes(entry.kind)) {
        const key = JSON.stringify(path);
        groups.set(key, entry);
        filter.add(new Option(entry.name, key));
      }
      addFilters(entry.children, path);
    }
  }
  addFilters(catalogue);

  function matchingTree(entry, query) {
    const searchable = normalize([entry.name, entry.kind, entry.summary, ...entry.aliases].join(' '));
    if (!query || searchable.includes(query)) return entry;
    const children = entry.children.map(child => matchingTree(child, query)).filter(Boolean);
    return children.length ? { ...entry, children } : null;
  }

  function renderEntry(entry, depth, searching) {
    const section = document.createElement(depth ? 'section' : 'article');
    const heading = document.createElement('h' + Math.min(3 + depth, 6));
    heading.textContent = entry.name;
    const kind = document.createElement('small');
    kind.textContent = entry.kind;
    section.append(heading, kind);

    const description = document.createElement('p');
    description.textContent = entry.summary || (entry.children.length
      ? 'Name origins and history are awaiting source review.'
      : 'This entry is awaiting a sourced profile.');
    section.append(description);

    if (entry.aliases.length) {
      const names = document.createElement('p');
      names.textContent = 'Also indexed under ' + entry.aliases.join(', ');
      section.append(names);
    }

    if (entry.sources?.length) {
      const references = document.createElement('ul');
      references.className = 'repository-sources';
      references.setAttribute('aria-label', 'Sources for ' + entry.name);
      for (const source of entry.sources) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = source.url;
        link.textContent = source.label;
        item.append(link);
        references.append(item);
      }
      section.append(references);
    }

    if (entry.children.length) {
      const details = document.createElement('details');
      details.open = searching || depth === 0;
      const toggle = document.createElement('summary');
      toggle.textContent = 'Browse ' + entry.children.length + ' entries';
      details.append(toggle, ...entry.children.map(child => renderEntry(child, depth + 1, searching)));
      section.append(details);
    }
    return section;
  }

  function render() {
    const query = normalize(search.value);
    const selected = filter.value ? [groups.get(filter.value)] : catalogue;
    const matches = selected.map(entry => matchingTree(entry, query)).filter(Boolean);
    results.replaceChildren(...matches.map(entry => renderEntry(entry, 0, Boolean(query))));
    status.textContent = matches.length
      ? matches.length + (matches.length === 1 ? ' group shown' : ' groups shown')
      : 'No matches found. Try another name or select All groups.';
  }

  search.addEventListener('input', render);
  filter.addEventListener('change', render);
  render();
})();
