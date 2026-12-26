// Each workspace owns its list. Filter the rendered reference without
// changing any solver state or removing nodes that the engine updates.
(() => {
  for (const panel of document.querySelectorAll('.strategies-side .strategies')) {
    const list = panel.querySelector('ol');
    const bar = panel.querySelector('.strategies-bar');
    const find = document.createElement('input');
    find.type = 'search';
    find.className = 'rule-filter';
    find.placeholder = 'Find a rule';
    find.setAttribute('aria-label', 'Find a deduction rule');
    find.setAttribute('aria-controls', list.id);
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    bar.append(find, status);

    function filter() {
      const query = find.value.trim().toLowerCase();
      let group = null, matches = 0;
      for (const item of list.children) {
        if (item.classList.contains('variant-bar')) {
          group = item;
          item.hidden = Boolean(query);
          continue;
        }
        const title = item.querySelector('b')?.textContent || '';
        const explanation = item.querySelector('.sdesc')?.textContent || '';
        const text = [group?.firstChild?.textContent, title, explanation].join(' ');
        item.hidden = !text.toLowerCase().includes(query);
        if (!item.hidden) {
          matches++;
          if (group) group.hidden = false;
        }
      }
      list.classList.toggle('filtered', Boolean(query));
      status.className = query && !matches ? 'no-rules' : 'sr-only';
      status.textContent = !query ? '' : !matches ? 'No matching rules.' :
        matches + (matches === 1 ? ' match' : ' matches');
    }

    find.addEventListener('input', () => {
      filter();
      panel.scrollTop = 0;
    });
    // Some solvers rebuild the reference on a step or a variant change.
    new MutationObserver(() => {
      if (find.value.trim()) filter();
    }).observe(list, { childList: true });
  }
})();
