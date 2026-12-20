const themeSwitch = document.querySelector('.theme-switch');
const themeButtons = themeSwitch.querySelectorAll('[data-color-theme]');
const themedFrames = document.querySelectorAll('figure[data-frame]');
const frameInfo = {
  registry: ['Реестр электрооборудования', 'Реестр электрооборудования со сроками поверок и размещением приборов по бригадам', 1920, 1080],
  verifications: ['Ближайшие и просроченные поверки', 'Список приборов с ближайшими и просроченными поверками', 1920, 1080],
  stock: ['Склад · Что можно выдать взамен', 'Склад, остатки и готовые к выдаче приборы', 1920, 1080],
  replacement: ['Замена в бригаде', 'Форма плановой замены прибора в бригаде', 802, 692],
  requests: ['Очередь заявок на тестовых данных', 'Очередь заявок со службой, бригадой, сроком и статусом', 1920, 1080],
  queue: ['Заявка из MAX в очереди службы', 'Заявка на замену двух светильников после подачи через MAX', 1920, 1080],
  history: ['Та же заявка после приёмки', 'Заявка на замену двух светильников в истории после приёмки через MAX', 1920, 1080],
  statistics: ['Статистика по службам', 'Отчёт о сроках исполнения и заявках технических служб', 1920, 1080],
  'docs-card': ['Паспорт, сертификат поверки и акт у газоанализатора DEMO-0013', 'Вкладка «Документы» у газоанализатора DEMO-0013 с тремя учебными PDF', 1152, 730],
  'docs-explorer': ['Проводник документов · сертификаты поверки есть у девяти из десяти газоанализаторов', 'Проводник с копиями сертификатов и отметкой об отсутствующей копии', 1440, 912],
  'docs-pdf': ['Обложка паспорта газоанализатора «Микросенс М3 (PID)» · DEMO-0013', 'Обезличенная обложка паспорта «Микросенс М3 (PID)» с отметкой «ДЕМО»', 1152, 730],
  'docs-missing': ['У газоанализатора DEMO-0023 нет копии сертификата поверки', 'Карточка газоанализатора DEMO-0023 с отметкой об отсутствующей копии сертификата', 1152, 730],
};

function renderFrame(figure) {
  const key = figure.dataset.frame;
  const [caption, alternative, width, height] = frameInfo[key];
  const source = `./assets/prototype/${key}-${document.documentElement.dataset.theme}.webp?v=${screenRevision}`;
  const link = figure.querySelector('[data-screen]');
  const image = link.querySelector('img');
  const label = figure.querySelector('[data-frame-label]');

  link.href = source;
  link.dataset.caption = caption;
  figure.querySelector('[data-enlarge]').href = source;
  image.width = width;
  image.height = height;
  image.alt = alternative;
  image.src = source;

  if (label && label.textContent !== caption) label.textContent = caption;
  const samplePdf = figure.querySelector('[data-doc-sample]');
  if (samplePdf) samplePdf.hidden = key !== 'docs-pdf';
}

function useTheme() {
  const url = new URL(location.href);
  const theme = url.searchParams.get('theme') === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  for (const button of themeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.colorTheme === theme));
  }
  for (const figure of themedFrames) renderFrame(figure);
  for (const link of document.querySelectorAll('[data-module-page]')) {
    const target = new URL(link.href);
    target.searchParams.set('v', screenRevision);
    if (theme === 'dark') target.searchParams.set('theme', theme);
    else target.searchParams.delete('theme');
    link.href = target.href;
  }
  document.dispatchEvent(new Event('demo-theme'));
}

for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.set('theme', button.dataset.colorTheme);
    history.replaceState(null, '', url);
    useTheme();
  });
}

for (const figure of document.querySelectorAll('.desktop-tour')) {
  const controls = figure.querySelector('.tour-controls');
  for (const button of controls.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      controls.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      figure.dataset.frame = button.dataset.step;
      renderFrame(figure);
    });
  }
  controls.hidden = false;
}

useTheme();
themeSwitch.hidden = false;
