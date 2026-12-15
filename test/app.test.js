import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function withServer(fetchImpl, fn) {
  const server = createApp(fetchImpl).listen(0);
  await new Promise((r) => server.once('listening', r));
  try {
    await fn(`http://localhost:${server.address().port}`);
  } finally {
    server.close();
  }
}

const ok = (body) => new Response(JSON.stringify(body), { status: 200 });

const SECRET = 'test-secret';
process.env.MYOPERATOR_WEBHOOK_SECRET = SECRET;

function postCallSummary(base, payload, headers = { 'x-webhook-secret': SECRET }) {
  return fetch(`${base}/api/myoperator/call-summary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ event_type: 'call.summary', payload }),
  });
}

test('returns transcript and summary', async () => {
  const fake = async (url) =>
    url.includes('/audio')
      ? ok({ text: 'hello world' })
      : url.endsWith('.mp3')
        ? new Response('audio')
        : ok({ choices: [{ message: { content: 'a summary' } }] });

  await withServer(fake, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/x.mp3' }),
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { transcript: 'hello world', summary: 'a summary' });
  });
});

test('rejects invalid url with 400', async () => {
  await withServer(fetch, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'not-a-url' }),
    });
    assert.equal(res.status, 400);
  });
});

test('returns 422 when audio download fails', async () => {
  const fake = async () => new Response('', { status: 404 });

  await withServer(fake, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/x.mp3' }),
    });
    assert.equal(res.status, 422);
  });
});

test('returns 502 when transcription fails', async () => {
  const fake = async (url) =>
    url.endsWith('.mp3') ? new Response('audio') : new Response('', { status: 500 });

  await withServer(fake, async (base) => {
    const res = await fetch(`${base}/api/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com/x.mp3' }),
    });
    assert.equal(res.status, 502);
  });
});

test('rejects call.summary with a bad webhook secret', async () => {
  await withServer(fetch, async (base) => {
    const res = await postCallSummary(base, { recording_filename: 'a.mp3' }, { 'x-webhook-secret': 'nope' });
    assert.equal(res.status, 401);
  });
});

test('accepts call.summary with a recording', async () => {
  const fake = async () => ok({ status: 'success', url: 'https://rec.example.com/a.mp3' });

  await withServer(fake, async (base) => {
    const res = await postCallSummary(base, { recording_filename: 'a.mp3' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { accepted: true });
  });
});

test('ignores call.summary without a recording', async () => {
  await withServer(fetch, async (base) => {
    const res = await postCallSummary(base, { recording_filename: '' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ignored: true });
  });
});

test('resolves, transcribes and summarizes the recording in the background', async () => {
  const calls = [];
  const fake = async (url) => {
    calls.push(url);
    return url.includes('/recordings/link')
      ? ok({ status: 'success', url: 'https://rec.example.com/a.mp3' })
      : url.endsWith('.mp3')
        ? new Response('audio')
        : url.includes('/audio')
          ? ok({ text: 'hello world' })
          : ok({ choices: [{ message: { content: 'a summary' } }] });
  };

  const logged = [];
  const original = console.log;
  console.log = (v) => logged.push(v);
  try {
    await withServer(fake, async (base) => {
      const res = await postCallSummary(base, { recording_filename: 'a-v2.mp3' });
      assert.equal(res.status, 200);
      for (let i = 0; i < 100 && !logged.length; i++) await new Promise((r) => setTimeout(r, 10));
    });
  } finally {
    console.log = original;
  }

  assert.ok(calls[0].includes('file=a-v2.mp3'));
  assert.equal(calls[1], 'https://rec.example.com/a.mp3');
  assert.match(logged[0], /a summary/);
});

