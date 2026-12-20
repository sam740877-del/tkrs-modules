const origins = new Set(['https://oil-service.cv', 'https://tkrs-uchet.gitverse.site', 'https://sam740877-del.github.io']);
const topics = new Set(['Электро', 'Заявки', 'БПО', 'ТБ']);
const maxBytes = 16384;

function reply(status, origin, data = {ok: status === 200}) {
  const headers = {'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin'};
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return new Response(status === 204 ? null : JSON.stringify(data), {status, headers});
}

async function readQuestion(request) {
  if (!request.body) throw new TypeError('Missing body');
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let length = 0;
  let text = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new RangeError('Body limit');
      }
      text += decoder.decode(value, {stream: true});
    }
  } finally {
    reader.releaseLock();
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/question') return reply(404);
    const origin = request.headers.get('Origin');
    if (!origins.has(origin)) return reply(403);
    if (request.method === 'OPTIONS') return reply(204, origin);
    if (request.method !== 'POST') return reply(405, origin);
    if (request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return reply(415, origin);
    }
    if (Number(request.headers.get('Content-Length')) > maxBytes) return reply(413, origin);
    const limited = await env.QUESTION_RATE.limit({key: request.headers.get('CF-Connecting-IP') || 'unknown'});
    if (!limited.success) return reply(429, origin);

    let data;
    try {
      data = await readQuestion(request);
    } catch (error) {
      return reply(error instanceof RangeError ? 413 : 400, origin);
    }
    if (!data || !topics.has(data.topic) || typeof data.reply !== 'string' || typeof data.message !== 'string') {
      return reply(400, origin);
    }
    const {topic, website} = data;
    const contact = data.reply.trim();
    const question = data.message.trim();
    if (contact.length < 3 || contact.length > 120 || /[\u0000-\u001f\u007f]/.test(contact) ||
        question.length < 5 || question.length > 2000) {
      return reply(400, origin);
    }
    if (website) return reply(200, origin);

    const reference = 'TKRS-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    try {
      await env.QUESTION_EMAIL.send({
        from: {email: 'questions@forms.oil-service.cv', name: 'Модули ТКРС'},
        to: 'yapryntzev2010@yandex.ru',
        subject: `[${reference}] Вопрос с сайта · ${topic}`,
        text: `Модуль: ${topic}\nКонтакт для ответа: ${contact}\n\n${question}`,
      });
    } catch (error) {
      console.error('Question email delivery:', error?.code || 'unknown');
      return reply(503, origin);
    }
    return reply(200, origin, {ok: true, reference});
  },
};
