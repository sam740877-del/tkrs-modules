(() => {
  'use strict';
  const assetBase = new URL('./assets/prototype/', document.currentScript.src);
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
    const url = new URL(`${file}-${document.documentElement.dataset.theme}.webp?v=${screenRevision}`, assetBase).href;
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
    mobileImage.src = new URL(`sync-max-${app}-${currentStep.stage}-${theme}.webp?v=${screenRevision}`, assetBase).href;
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

})();
