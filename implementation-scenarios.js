for (const card of document.querySelectorAll('[data-card-tabs]')) {
  const tabs = Array.from(card.querySelectorAll('[role="tab"]'));
  function select(tab) {
    for (const item of tabs) {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    }
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const next = {
        ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
        ArrowRight: tabs[(index + 1) % tabs.length],
        Home: tabs[0],
        End: tabs[tabs.length - 1],
      }[event.key];
      if (!next) return;
      event.preventDefault();
      select(next);
      next.focus();
    });
  }
}

for (const example of document.querySelectorAll('[data-sling-demo]')) {
  const before = example.querySelector('[data-sling-before]');
  const after = example.querySelector('[data-sling-after]');
  const confirm = example.querySelector('[data-sling-confirm]');
  const reset = example.querySelector('[data-sling-reset]');
  const previous = example.querySelector('[data-sling-row-old]');
  const issued = example.querySelector('[data-sling-row-issued]');
  function showReplacement(replaced) {
    before.hidden = replaced;
    after.hidden = !replaced;
    if (previous) previous.hidden = replaced;
    if (issued) issued.hidden = !replaced;
  }
  confirm.addEventListener('click', (event) => {
    showReplacement(true);
    if (event.isTrusted) after.querySelector('[tabindex="-1"]').focus();
  });
  reset.addEventListener('click', (event) => {
    showReplacement(false);
    if (event.isTrusted) confirm.focus();
  });
}
