const viewer = document.querySelector('#screen-viewer');
const viewerImage = document.querySelector('#viewer-image');
const viewerCaption = document.querySelector('#screen-caption');
const viewerOriginal = document.querySelector('#viewer-original');

for (const link of document.querySelectorAll('[data-screen], [data-enlarge]')) {
  link.addEventListener('click', (event) => {
    if (typeof viewer.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const screen = link.closest('figure').querySelector('[data-screen]');
    event.preventDefault();
    viewerImage.src = screen.href;
    viewerImage.alt = screen.querySelector('img').alt;
    viewerCaption.textContent = screen.dataset.caption;
    viewerOriginal.href = screen.href;
    viewer.showModal();
  });
}

const topic = document.querySelector('#topic');
if (topic) setupContact(topic);

function setupContact(topic) {
  const copy = document.querySelector('#copy-request');
  const status = document.querySelector('#request-status');
  const draft = document.querySelector('#request-text');
  const process = document.querySelector('#contact-process');
  const processDetails = document.querySelector('#process-details');
  const subjects = {
    'Электро': 'показ модуля учёта электрооборудования',
    'Заявки': 'показ модуля учёта заявок',
    'БПО': 'бесплатную демоверсию модуля учёта БПО под наш участок',
    'ТБ': 'бесплатную демоверсию модуля контроля документов и допусков под наш участок',
  };
  const demoSubjects = {
    'Электро': 'бесплатную демоверсию модуля учёта электрооборудования',
    'Заявки': 'бесплатную демоверсию модуля учёта заявок',
  };
  let requestDemo = false;
  const initialStatus = status.textContent;
  const requestedTopic = new URLSearchParams(location.search).get('module');
  if (Object.hasOwn(subjects, requestedTopic)) topic.value = requestedTopic;

  function isCustomDemo() {
    return topic.value === 'БПО' || topic.value === 'ТБ';
  }

  function resetDraft() {
    status.textContent = initialStatus;
    draft.hidden = true;
    if (process) process.hidden = !isCustomDemo();
  }

  topic.addEventListener('change', () => {
    requestDemo = false;
    resetDraft();
  });
  for (const link of document.querySelectorAll('[data-topic]')) {
    link.addEventListener('click', () => {
      topic.value = link.dataset.topic;
      requestDemo = link.dataset.intent === 'demo';
      resetDraft();
    });
  }

  resetDraft();
  processDetails?.addEventListener('input', resetDraft);
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const subject = (requestDemo && demoSubjects[topic.value]) || subjects[topic.value];
    const lines = [`Добрый день! Хочу обсудить ${subject}.`, 'Компания и участок: …'];
    if (isCustomDemo() && processDetails) {
      lines.push(`Как у нас устроена работа: ${processDetails.value.trim() || '…'}`);
    }
    lines.push('Удобное время для разговора: …');
    const message = lines.join('\n');
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Черновик скопирован. Отправьте его через любой из контактов ниже.';
    } catch {
      draft.value = message;
      draft.hidden = false;
      draft.focus();
      draft.select();
      status.textContent = 'Черновик выделен. Его можно скопировать вручную.';
    }
  });
}
