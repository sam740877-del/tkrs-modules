(() => {
  if (location.origin !== 'https://oil-service.cv') return;

  const counter = 115212977;
  const showRequestGoals = new Map([['БПО', 'request_bpo_sent'], ['ТБ', 'request_tb_sent']]);
  const queue = window.ym = window.ym || function () {
    (queue.a ??= []).push(arguments);
  };
  queue.l = Date.now();
  queue(counter, 'init', {
    accurateTrackBounce: true,
    clickmap: true,
    trackLinks: true,
    webvisor: false,
  });

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
  document.head.append(tag);

  document.addEventListener('click', (event) => {
    const item = event.target instanceof Element && event.target.closest('[data-metrika-goal]');
    if (item) window.ym(counter, 'reachGoal', item.dataset.metrikaGoal);
  });
  document.addEventListener('contact-draft-copied', () => {
    window.ym(counter, 'reachGoal', 'contact_copy');
  });
  document.addEventListener('show-request-sent', (event) => {
    const goal = showRequestGoals.get(event.detail);
    if (goal) window.ym(counter, 'reachGoal', goal);
  });
})();
