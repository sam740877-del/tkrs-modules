const viewer = document.querySelector('#screen-viewer');
const viewerImage = document.querySelector('#viewer-image');
const viewerCaption = document.querySelector('#screen-caption');
const viewerOriginal = document.querySelector('#viewer-original');
const screenRevision = 'oilfield-adaptation-20261220';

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
if (topic) {
  setupContact(topic);
  setupQuestionForm(topic);
}

const demoReleases = {
  elektro: '1.6.6 · 135 МБ',
  zayavki: '3.6.5 · 142 МБ',
};
for (const label of document.querySelectorAll('[data-demo-release]')) {
  label.textContent = demoReleases[label.dataset.demoRelease] || '';
}

for (const button of document.querySelectorAll('[data-copy-download]')) {
  const transfer = button.closest('.demo-transfer');
  const link = button.closest('.demo-panel').querySelector('a[download]');
  const fallback = transfer.querySelector('label');
  const input = fallback.querySelector('input');
  const status = transfer.querySelector('[role="status"]');
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link.href);
      fallback.hidden = true;
      status.textContent = 'Ссылка скопирована.';
    } catch {
      input.value = link.href;
      fallback.hidden = false;
      input.focus();
      input.select();
      status.textContent = 'Скопируйте выделенную ссылку.';
    }
  });
}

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

  topic.addEventListener('change', resetDraft);
  for (const link of document.querySelectorAll('[data-topic]')) {
    link.addEventListener('click', () => {
      topic.value = link.dataset.topic;
      resetDraft();
    });
  }

  resetDraft();
  processDetails?.addEventListener('input', resetDraft);
  topic.closest('.contact-topic').hidden = false;
  status.hidden = false;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const subject = subjects[topic.value];
    const lines = [`Добрый день! Хочу обсудить ${subject}.`, 'Компания и участок: …'];
    if (isCustomDemo() && processDetails) {
      lines.push(`Как у нас устроена работа: ${processDetails.value.trim() || '…'}`);
    }
    lines.push('Удобное время для разговора: …');
    const message = lines.join('\n');
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Черновик скопирован. Отправьте его через удобный контакт.';
      document.dispatchEvent(new Event('contact-draft-copied'));
    } catch {
      draft.value = message;
      draft.hidden = false;
      draft.focus();
      draft.select();
      status.textContent = 'Черновик выделен. Его можно скопировать вручную.';
    }
  });
}

function setupQuestionForm(topic) {
  const form = document.querySelector('#question-form');
  const status = document.querySelector('#question-status');
  const endpoint = form.dataset.questionEndpoint;
  const preview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (!endpoint && !preview) return;

  const send = form.querySelector('button[type="submit"]');
  form.hidden = false;
  if (preview) status.textContent = 'Локальный пример. Письмо не отправляется.';

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    const reply = fields.get('reply').trim();
    const message = fields.get('message').trim();
    if (reply.length < 3 || message.length < 5) {
      status.textContent = 'Укажите контакт для ответа и напишите вопрос.';
      return;
    }
    if (preview) {
      status.textContent = 'Форма проверена. В локальном примере письмо не отправляется.';
      return;
    }

    send.disabled = true;
    status.textContent = 'Отправляем вопрос…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({topic: topic.value, reply, message, website: fields.get('website')}),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error('Question was not delivered');
      form.reset();
      status.textContent = 'Вопрос отправлен. Ответим по указанному контакту.';
    } catch {
      status.textContent = 'Не удалось отправить вопрос. Попробуйте ещё раз или напишите на почту.';
    } finally {
      send.disabled = false;
    }
  });
}
