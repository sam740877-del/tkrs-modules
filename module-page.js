(() => {
  const picker = document.querySelector('.theme-switch');
  const choices = picker.querySelectorAll('[data-color-theme]');

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    for (const choice of choices) {
      choice.setAttribute('aria-pressed', String(choice.dataset.colorTheme === theme));
    }
    for (const link of document.querySelectorAll('[data-screen], [data-enlarge]')) {
      if (link.closest('#max-demo')) continue;
      const shot = link.getAttribute('href').replace(/-(light|dark)\.webp(?=\?|$)/, '-' + theme + '.webp');
      link.setAttribute('href', shot);
      const image = link.querySelector('img');
      if (image && image.getAttribute('src') !== shot) image.setAttribute('src', shot);
    }
    for (const link of document.querySelectorAll('a[data-theme-link]')) {
      const target = new URL(link.href);
      target.searchParams.set('v', screenRevision);
      if (theme === 'dark') target.searchParams.set('theme', theme);
      else target.searchParams.delete('theme');
      link.href = target.href;
    }
    document.dispatchEvent(new Event('demo-theme'));
  }

  for (const choice of choices) {
    choice.addEventListener('click', () => {
      const url = new URL(location.href);
      url.searchParams.set('theme', choice.dataset.colorTheme);
      history.replaceState(null, '', url);
      setTheme(choice.dataset.colorTheme);
    });
  }
  setTheme(new URL(location.href).searchParams.get('theme') === 'dark' ? 'dark' : 'light');
  picker.hidden = false;
})();
