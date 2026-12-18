// Musikarchiv: Mappen als Reiter und sortierbare Tabellen.

function initMusikTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-musik-tab]'));
  if (!tabs.length) return;

  function activateTab(tab, updateHash = true) {
    const panelId = tab.dataset.musikTab;
    const panel = document.getElementById(panelId);
    if (!panel) return;

    tabs.forEach(otherTab => {
      const isActive = otherTab === tab;
      otherTab.setAttribute('aria-selected', String(isActive));
      otherTab.classList.toggle('is-active', isActive);
      const otherPanel = document.getElementById(otherTab.dataset.musikTab);
      if (otherPanel) otherPanel.hidden = !isActive;
    });

    if (updateHash) history.replaceState(null, '', `#${panelId}`);
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => activateTab(tab));
  });

  const initialTab = tabs.find(tab => `#${tab.dataset.musikTab}` === window.location.hash) || tabs[0];
  activateTab(initialTab, false);
}

function initMusikTables() {
  document.querySelectorAll('.musik-table').forEach(table => {
    const headers = Array.from(table.querySelectorAll('th[data-sort-type]'));
    const tbody = table.querySelector('tbody');
    if (!headers.length || !tbody) return;

    function sortRows(columnIndex, direction, type) {
      const factor = direction === 'ascending' ? 1 : -1;
      const rows = Array.from(tbody.querySelectorAll('tr'));

      rows.sort((a, b) => {
        const aValue = (a.children[columnIndex]?.textContent || '').trim();
        const bValue = (b.children[columnIndex]?.textContent || '').trim();
        const aEmpty = aValue === '';
        const bEmpty = bValue === '';
        if (aEmpty || bEmpty) {
          if (aEmpty && bEmpty) return 0;
          return aEmpty ? 1 : -1;
        }

        if (type === 'number') {
          const aNumber = Number.parseInt(aValue, 10);
          const bNumber = Number.parseInt(bValue, 10);
          return (aNumber - bNumber) * factor;
        }

        return aValue.localeCompare(bValue, 'de', { sensitivity: 'base', numeric: true }) * factor;
      });

      tbody.append(...rows);
    }

    headers.forEach((header, columnIndex) => {
      const button = header.querySelector('.musik-sort-button');
      if (!button) return;

      button.addEventListener('click', () => {
        const isCurrentColumn = table.dataset.sortColumn === String(columnIndex);
        const currentDirection = table.dataset.sortDirection || 'none';
        const nextDirection = isCurrentColumn && currentDirection === 'ascending'
          ? 'descending'
          : 'ascending';

        headers.forEach(h => h.setAttribute('aria-sort', 'none'));
        header.setAttribute('aria-sort', nextDirection);
        table.dataset.sortColumn = String(columnIndex);
        table.dataset.sortDirection = nextDirection;
        sortRows(columnIndex, nextDirection, header.dataset.sortType || 'text');
      });
    });
  });
}

initMusikTabs();
initMusikTables();
