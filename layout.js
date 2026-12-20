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

const evidence = document.querySelector('#demo-evidence');
const mobileCrop = evidence.querySelector('.max-crop');
const mobileImage = mobileCrop.querySelector('img');
const mobileNote = evidence.querySelector('[data-evidence-note]');
const desktopProof = document.querySelector('#max-desktop-proof');
const desktopLink = desktopProof.querySelector('[data-screen]');
const desktopZoom = desktopProof.querySelector('[data-enlarge]');
const desktopImage = desktopLink.querySelector('img');
const desktopSource = desktopProof.querySelector('[data-desktop-source]');
const desktopOutcome = desktopProof.querySelector('[data-desktop-outcome]');

const desktopRuns = {
  requests: {
    draft: ['sync-request-draft', 'До подачи очередь энергослужбы пуста. После синхронизации с ПК здесь появится заявка из MAX.'],
    work: ['role-service-active', 'Заявка №1 от КРС-7 уже в очереди энергослужбы. Видно, что нужно сделать и до какого срока.'],
    check: ['sync-request-check-direct', 'Служба отметила выполнение. В очереди видно, что заявка №1 ждёт приёмки мастером.'],
    reason: ['sync-request-check-direct', 'Пока мастер проверяет причину возврата, заявка №1 остаётся на приёмке.'],
    retry: ['sync-request-return-history', 'Замечание мастера сохранено в событиях заявки №1. Служба видит, что исправить.'],
    checkAgain: ['role-service-submitted', 'После повторной сдачи та же заявка №1 снова ждёт приёмки в MAX.'],
    closed: ['sync-request-closed-direct', 'Мастер принял работу. Заявка №1 закрыта и доступна в истории.'],
    closedAfterReturn: ['role-service-closed', 'После исправления мастер принял работу. Заявка №1 закрыта и доступна в истории.'],
    manager: ['sync-request-manager-direct', 'Руководитель видит, что заявка №1 принята с первой сдачи. Возвратов нет.'],
    managerAfterReturn: ['role-admin-statistics', 'Руководитель видит две сдачи по заявке №1: один возврат и окончательную приёмку.'],
  },
  elektro: {
    draft: ['sync-electro-draft', 'В реестре у КРС-7 числится ДЕМО-014. По дате поверки видно, какой прибор пора заменить.'],
    review: ['sync-electro-review', 'Замена ДЕМО-014 на ДЕМО-028 появилась во входящих. Главный энергетик сверяет оба номера перед подтверждением.'],
    dispute: ['sync-electro-review', 'До отправки причины замена ДЕМО-014 на ДЕМО-028 остаётся во входящих и ждёт решения.'],
    approved: ['sync-electro-approved', 'У КРС-7 теперь числится ДЕМО-028. Реестр обновился после подтверждения из MAX.'],
    disputed: ['sync-electro-disputed', 'Причина оспаривания сохранена рядом с ДЕМО-014. Пока главный энергетик разбирается, прибор в учёте бригады остаётся прежним.'],
  },
};

const maxCaptures = {
  requests: {
    draft: [565, 'Мастер проверяет бригаду, службу и срок перед подачей заявки.'],
    work: [410, 'MAX подтвердил подачу заявки №1 о светильниках в вагоне-сушилке.'],
    check: [428, 'Мастер получил отчёт о выполнении и может принять или вернуть работу.'],
    reason: [186, 'MAX запрашивает причину возврата.'],
    retry: [237, 'MAX подтвердил, что заявка вернулась в работу.'],
    closed: [217, 'MAX подтвердил, что мастер принял работу и заявка закрыта.'],
  },
  elektro: {
    draft: [454, 'Монтёр проверяет номера ДЕМО-014 и ДЕМО-028 перед отправкой.'],
    review: [470, 'Начальник получает на проверку запрос о замене ДЕМО-014 на ДЕМО-028.'],
    approved: [290, 'Бот сообщил, что замена газоанализатора применена.'],
  },
};
let currentStep;

function renderDesktopProof() {
  if (!currentStep) return;
  const { scenario, stage, returns } = currentStep;
  const branch = returns ? { check: 'checkAgain', closed: 'closedAfterReturn', manager: 'managerAfterReturn' } : {};
  const [file, caption] = desktopRuns[scenario][branch[stage] ?? stage];
  const url = `./assets/prototype/${file}-${document.documentElement.dataset.theme}.webp?v=${screenRevision}`;
  desktopLink.href = url;
  desktopLink.dataset.caption = caption;
  desktopZoom.href = url;
  desktopImage.alt = caption;
  desktopImage.src = url;
  const app = scenario === 'requests' ? 'модуля учёта заявок' : 'модуля учёта электрооборудования';
  desktopSource.textContent = `Реальный скриншот ${app} · тестовые данные`;
  desktopOutcome.textContent = caption;
}

function renderMaxProof() {
  const theme = document.documentElement.dataset.theme;
  const mobile = currentStep && maxCaptures[currentStep.scenario][currentStep.stage];
  evidence.hidden = !mobile;
  if (!mobile) {
    evidence.open = false;
    return;
  }
  if (!evidence.open) return;
  const [height, caption] = mobile;
  const app = currentStep.scenario === 'requests' ? 'request' : 'electro';
  mobileCrop.style.aspectRatio = `1080 / ${height}`;
  mobileImage.height = height;
  mobileImage.src = `./assets/prototype/sync-max-${app}-${currentStep.stage}-${theme}.webp?v=${screenRevision}`;
  mobileImage.alt = caption;
  mobileNote.textContent = caption;
}

document.addEventListener('demo-step', ({ detail }) => {
  currentStep = detail.stage === 'off' ? null : detail;
  renderDesktopProof();
  renderMaxProof();
});
evidence.addEventListener('toggle', renderMaxProof);
document.addEventListener('demo-theme', () => {
  renderDesktopProof();
  renderMaxProof();
});

